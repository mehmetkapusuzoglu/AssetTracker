/**
 * Price API client for fetching real-time prices
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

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
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/v1/prices/current?type=${type}&symbol=${symbol}`
    );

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
  currency: string;
}

export async function fetchMultiplePrices(
  assets: Array<{ type: string; symbol: string }>
): Promise<Map<string, PriceWithCurrency>> {
  const prices = new Map<string, PriceWithCurrency>();

  const url = `${API_BASE_URL}/api/v1/prices/bulk`;
  const requestBody = {
    assets: assets.map(a => ({ 
      type: a.type.toUpperCase(), 
      symbol: a.symbol.toUpperCase() 
    })),
  };

  console.log('🔍 Fetching prices from:', url);
  console.log('📦 Request body:', JSON.stringify(requestBody, null, 2));

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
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
