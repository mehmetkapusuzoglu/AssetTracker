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

/** Normalize for TR-aware matching (İ/I/ı and other diacritics). */
function normalizeSearchText(value: string): string {
  return String(value || '')
    .toLocaleLowerCase('tr-TR')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .trim();
}

function scoreStockMatch(symbol: string, name: string, query: string): number {
  if (!query) return 0;
  if (symbol === query) return 100;
  if (symbol.startsWith(query)) return 90;
  if (name.startsWith(query)) return 80;
  if (symbol.includes(query)) return 70;
  if (name.includes(query)) return 60;
  // Multi-word company names: match any word prefix (e.g. "aselsan" in "ASELSAN ELEKTRONIK...")
  const words = name.split(/\s+/);
  if (words.some((w) => w.startsWith(query))) return 75;
  if (words.some((w) => w.includes(query))) return 55;
  return 0;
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

    const queryNorm = normalizeSearchText(query);
    const filtered = allStocks
      .filter((stock: any) => {
        const isBIST = !stock.exchange || stock.exchange === 'BIST' || stock.mic_code === 'XIST';
        if (!isBIST && stock.exchange) {
          return false;
        }

        const symbol = normalizeSearchText(stock.symbol || '');
        const name = normalizeSearchText(stock.name || '');
        return scoreStockMatch(symbol, name, queryNorm) > 0;
      })
      .map((stock: any) => ({
        symbol: stock.symbol || '',
        name: stock.name || '',
        currency: stock.currency || 'TRY',
        exchange: stock.exchange || 'BIST',
        country: stock.country || 'Turkey',
      }))
      .sort((a: StockSymbol, b: StockSymbol) => {
        const scoreDiff =
          scoreStockMatch(normalizeSearchText(b.symbol), normalizeSearchText(b.name), queryNorm) -
          scoreStockMatch(normalizeSearchText(a.symbol), normalizeSearchText(a.name), queryNorm);
        if (scoreDiff !== 0) return scoreDiff;
        return a.symbol.localeCompare(b.symbol, 'tr');
      })
      .slice(0, 25);

    console.log(`📊 Filtered stocks count: ${filtered.length}`);

    return filtered;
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
