/**
 * Price API client for fetching real-time prices
 */

// API URL configuration
// Strategy: Always use Next.js API routes (same origin) unless explicitly set
// This works in both development and production
const getApiBaseUrl = (): string => {
  // If explicitly set via env, use it
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL;
  }
  
  // Always prefer same-origin (Next.js API routes) in browser
  // This works in both development and production
  if (typeof window !== 'undefined') {
    return ''; // Empty string = same origin (relative URLs)
  }
  
  // Server-side: use same origin
  return '';
};

const API_BASE_URL = getApiBaseUrl();

export interface PriceResponse {
  type: string;
  symbol: string;
  price: {
    value: number;
    currency: string;
    timestamp: string;
  };
}

export async function fetchCurrentPrice(
  type: string,
  symbol: string
): Promise<number | null> {
  // If API_BASE_URL is empty, use relative URL (same origin - Next.js API routes)
  const url = API_BASE_URL
    ? `${API_BASE_URL}/api/v1/prices/current?type=${type}&symbol=${symbol}`
    : `/api/v1/prices/current?type=${type}&symbol=${symbol}`;

  try {
    const response = await fetch(url);

    if (!response.ok) {
      console.error(`Failed to fetch price for ${symbol}:`, response.statusText);
      return null;
    }

    const data: PriceResponse = await response.json();
    return data.price.value;
  } catch (error) {
    console.error(`Error fetching price for ${symbol}:`, error);
    return null;
  }
}

export interface PriceWithCurrency {
  value: number;
  buyValue: number;
  currency: string;
}

export async function fetchMultiplePrices(
  assets: Array<{ type: string; symbol: string }>
): Promise<Map<string, PriceWithCurrency>> {
  const prices = new Map<string, PriceWithCurrency>();

  // Deduplicate by type:symbol so identical assets share one upstream fetch
  const uniqueAssets: Array<{ type: string; symbol: string }> = [];
  const seen = new Set<string>();
  for (const a of assets) {
    const key = `${a.type.toUpperCase()}:${a.symbol.toUpperCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    uniqueAssets.push({ type: a.type, symbol: a.symbol });
  }

  if (uniqueAssets.length === 0) {
    return prices;
  }

  // If API_BASE_URL is empty, use relative URL (same origin - Next.js API routes)
  const url = API_BASE_URL 
    ? `${API_BASE_URL}/api/v1/prices/bulk`
    : '/api/v1/prices/bulk';
  const requestBody = {
    assets: uniqueAssets.map(a => ({ 
      type: a.type.toUpperCase(), 
      symbol: a.symbol.toUpperCase() 
    })),
  };

  console.log('🔍 Fetching prices from:', url);
  console.log(
    `📦 Request body (${uniqueAssets.length} unique / ${assets.length} assets):`,
    JSON.stringify(requestBody, null, 2)
  );

  try {
    // First check if API is reachable (only in development with external API)
    if (API_BASE_URL && API_BASE_URL.includes('localhost')) {
      try {
        const healthCheckUrl = `${API_BASE_URL}/health`;
        const healthCheck = await fetch(healthCheckUrl, {
          method: 'GET',
          signal: AbortSignal.timeout(5000), // 5 second timeout
        });
        if (!healthCheck.ok) {
          console.warn('⚠️ API health check failed:', healthCheck.status);
        }
      } catch (healthError) {
        console.error('❌ API health check failed - API may not be running:', healthError);
        // Continue anyway, might be CORS or network issue
      }
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
      signal: AbortSignal.timeout(10000), // 10 second timeout
    });

    console.log('📡 Response status:', response.status, response.statusText);
    console.log('📡 Response URL:', response.url);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Failed to fetch bulk prices:', {
        status: response.status,
        statusText: response.statusText,
        url: response.url,
        error: errorText,
      });
      // Return empty map, will use existing prices
      return prices;
    }

    const data = await response.json();
    console.log('✅ Received data:', data);

    if (data.prices && Array.isArray(data.prices)) {
      data.prices.forEach((item: PriceResponse) => {
        const key = `${item.type.toUpperCase()}:${item.symbol.toUpperCase()}`;
        prices.set(key, {
          value: item.price.value,
          buyValue: item.price.buyValue ?? item.price.value,
          currency: item.price.currency,
        });
        console.log(`💰 Price for ${key}:`, item.price.value, item.price.currency);
      });
    } else {
      console.warn('⚠️ No prices in response:', data);
    }
  } catch (error: any) {
    console.error('❌ Error fetching bulk prices:', {
      error: error.message,
      stack: error.stack,
      url,
    });
    // Return empty map on error, will use existing prices
  }

  return prices;
}

/**
 * Check if API server is reachable
 */
export async function fetchHealthCheck(): Promise<boolean> {
  try {
    const healthUrl = API_BASE_URL 
      ? `${API_BASE_URL}/health`
      : '/api/health';
    
    const response = await fetch(healthUrl, { 
      signal: AbortSignal.timeout(5000) 
    });
    return response.ok;
  } catch (error) {
    console.error('❌ API Health Check failed:', error);
    return false;
  }
}
