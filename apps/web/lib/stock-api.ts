/**
 * Stock API client for symbol search and stock details
 */

const BIST_API_BASE_URL = 'https://assetapi.onrender.com';
const BIST_API_KEY = process.env.NEXT_PUBLIC_BIST_API_KEY || '550e8400-e29b-41d4-a716-446655440000';

// API URL configuration
// Strategy: Always use Next.js API routes (same origin) unless explicitly set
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

export interface StockSymbol {
  symbol: string;
  name: string;
  currency: string;
  exchange: string;
  country: string;
}

export interface StockDetails {
  symbol: string;
  name: string;
  currentPrice: number | null;
  currency: string;
  priceAvailable?: boolean;
  message?: string;
}

export async function searchStockSymbols(query: string): Promise<StockSymbol[]> {
  if (!query || query.length < 1) {
    return [];
  }

  try {
    // Try backend proxy first (to avoid CORS issues), fallback to direct API
    const useBackendProxy = true; // Set to false to use direct API
    const url = useBackendProxy 
      ? `${API_BASE_URL}/api/v1/stocks/search?query=${encodeURIComponent(query)}`
      : `${BIST_API_BASE_URL}/api/bist-stocks`;
    console.log('🔍 Searching BIST stocks:', url);
    console.log('🔍 Query:', query);
    console.log('🔍 Using backend proxy:', useBackendProxy);
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    console.log('📡 Response status:', response.status, response.statusText);
    console.log('📡 Response ok:', response.ok);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ Failed to search stocks:`, {
        status: response.status,
        statusText: response.statusText,
        error: errorText,
      });
      return [];
    }

    const data = await response.json();
    console.log('✅ Search response type:', typeof data);
    console.log('✅ Search response:', data);
    
    // Backend proxy returns { symbols: [...] }, direct API returns array
    const allStocks = useBackendProxy 
      ? (data.symbols || [])
      : (Array.isArray(data) ? data : []);
    
    console.log('✅ Search response is array:', Array.isArray(allStocks));
    console.log('✅ Search response length:', allStocks.length);
    console.log('✅ Search response first 3 items:', allStocks.slice(0, 3));
    console.log(`📊 Total stocks: ${allStocks.length}`);
    
    // If using backend proxy, it already filtered, just return
    if (useBackendProxy) {
      console.log(`✅ Returning ${allStocks.length} stocks from backend`);
      return allStocks;
    }
    
    // Filter stocks based on query (only if using direct API)
    // Note: Since this is /api/bist-stocks, all stocks should already be BIST stocks
    const queryLower = query.toLowerCase();
    const filtered = allStocks.filter((stock: any) => {
      // Optional: Double-check it's a BIST stock (but should already be)
      const isBIST = !stock.exchange || stock.exchange === 'BIST' || stock.mic_code === 'XIST';
      if (!isBIST && stock.exchange) {
        console.log(`⚠️ Skipping non-BIST stock: ${stock.symbol} (exchange: ${stock.exchange})`);
        return false;
      }
      
      // Filter by query
      const symbol = (stock.symbol || '').toLowerCase();
      const name = (stock.name || '').toLowerCase();
      const matches = symbol.includes(queryLower) || name.includes(queryLower);
      
      if (matches) {
        console.log(`✅ Match found: ${stock.symbol} - ${stock.name}`);
      }
      
      return matches;
    });
    
    console.log(`📊 Filtered stocks count: ${filtered.length}`);
    console.log(`📊 Filtered stocks:`, filtered.slice(0, 5).map((s: any) => `${s.symbol} - ${s.name}`));
    
    // Map to StockSymbol format (API already returns correct format)
    return filtered.map((stock: any) => ({
      symbol: stock.symbol || '',
      name: stock.name || '',
      currency: stock.currency || 'TRY',
      exchange: stock.exchange || 'BIST',
      country: stock.country || 'Turkey',
    }));
  } catch (error: any) {
    console.error(`❌ Error searching stocks:`, {
      error: error.message,
      stack: error.stack,
      name: error.name,
    });
    
    // Check if it's a CORS error
    if (error.message?.includes('CORS') || error.message?.includes('Failed to fetch')) {
      console.error('⚠️ CORS error detected. Consider using backend proxy.');
    }
    
    return [];
  }
}

export async function getStockDetails(symbol: string): Promise<StockDetails | null> {
  if (!symbol) {
    return null;
  }

  try {
    // Use BIST API directly
    const url = `${BIST_API_BASE_URL}/api/bist-stock-price/${encodeURIComponent(symbol)}`;
    console.log('🔍 Fetching stock price:', url);
    console.log('🔑 Using BIST API Key:', BIST_API_KEY.substring(0, 8) + '...');
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': BIST_API_KEY,
        'Authorization': `Bearer ${BIST_API_KEY}`,
        'api-key': BIST_API_KEY,
      },
    });

    console.log('📡 Price response status:', response.status, response.statusText);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ Failed to get stock price:`, {
        status: response.status,
        statusText: response.statusText,
        error: errorText,
      });
      return null;
    }

    const data = await response.json();
    console.log('✅ Stock price received:', data);
    
    // Extract last_price from response
    const lastPrice = data.last_price || null;
    
    return {
      symbol: symbol.toUpperCase(),
      name: data.name || symbol.toUpperCase(),
      currentPrice: lastPrice ? parseFloat(String(lastPrice)) : null,
      currency: data.currency || 'TRY',
      priceAvailable: lastPrice !== null && lastPrice !== undefined,
    };
  } catch (error: any) {
    console.error(`❌ Error getting stock price:`, {
      error: error.message,
      stack: error.stack,
    });
    return null;
  }
}
