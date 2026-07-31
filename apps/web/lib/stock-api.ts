/**
 * Stock API client for symbol search and stock details
 * Uses https://asset-api-three.vercel.app BIST endpoints
 */

const BIST_API_BASE_URL = 'https://asset-api-three.vercel.app';
const BIST_API_KEY = process.env.NEXT_PUBLIC_BIST_API_KEY || '550e8400-e29b-41d4-a716-446655440000';

const authHeaders = {
  'Content-Type': 'application/json',
  'X-API-Key': BIST_API_KEY,
  Authorization: `Bearer ${BIST_API_KEY}`,
  'api-key': BIST_API_KEY,
};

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
    const url = `${BIST_API_BASE_URL}/api/bist-stocks`;
    console.log('🔍 Searching BIST stocks:', url);
    console.log('🔍 Query:', query);

    const response = await fetch(url, {
      method: 'GET',
      headers: authHeaders,
    });

    console.log('📡 Response status:', response.status, response.statusText);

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
    const allStocks = Array.isArray(data) ? data : [];

    console.log(`📊 Total stocks from BIST API: ${allStocks.length}`);

    const queryLower = query.toLowerCase();
    const filtered = allStocks.filter((stock: any) => {
      const isBIST = !stock.exchange || stock.exchange === 'BIST' || stock.mic_code === 'XIST';
      if (!isBIST && stock.exchange) {
        return false;
      }

      const symbol = (stock.symbol || '').toLowerCase();
      const name = (stock.name || '').toLowerCase();
      return symbol.includes(queryLower) || name.includes(queryLower);
    });

    console.log(`📊 Filtered stocks count: ${filtered.length}`);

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
    return [];
  }
}

export async function getStockDetails(symbol: string): Promise<StockDetails | null> {
  if (!symbol) {
    return null;
  }

  try {
    const url = `${BIST_API_BASE_URL}/api/bist-stock-price/${encodeURIComponent(symbol)}`;
    console.log('🔍 Fetching stock price:', url);

    const response = await fetch(url, {
      method: 'GET',
      headers: authHeaders,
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
