import {BIST_API_BASE_URL, BIST_API_KEY} from '@/config';
import type {StockDetails, StockSymbol} from '@/types';

export type {StockDetails, StockSymbol};

const authHeaders = {
  'Content-Type': 'application/json',
  'X-API-Key': BIST_API_KEY,
  Authorization: `Bearer ${BIST_API_KEY}`,
  'api-key': BIST_API_KEY,
};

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
  const words = name.split(/\s+/);
  if (words.some(w => w.startsWith(query))) return 75;
  if (words.some(w => w.includes(query))) return 55;
  return 0;
}

export async function searchStockSymbols(query: string): Promise<StockSymbol[]> {
  if (!query || query.length < 1) return [];

  try {
    const response = await fetch(`${BIST_API_BASE_URL}/api/bist-stocks`, {
      method: 'GET',
      headers: authHeaders,
    });
    if (!response.ok) return [];

    const data = await response.json();
    const allStocks = Array.isArray(data) ? data : [];
    const queryNorm = normalizeSearchText(query);

    return allStocks
      .filter((stock: Record<string, string>) => {
        const isBIST =
          !stock.exchange ||
          stock.exchange === 'BIST' ||
          stock.mic_code === 'XIST';
        if (!isBIST && stock.exchange) return false;
        const symbol = normalizeSearchText(stock.symbol || '');
        const name = normalizeSearchText(stock.name || '');
        return scoreStockMatch(symbol, name, queryNorm) > 0;
      })
      .map((stock: Record<string, string>) => ({
        symbol: stock.symbol || '',
        name: stock.name || '',
        currency: stock.currency || 'TRY',
        exchange: stock.exchange || 'BIST',
        country: stock.country || 'Turkey',
      }))
      .sort((a: StockSymbol, b: StockSymbol) => {
        const scoreDiff =
          scoreStockMatch(
            normalizeSearchText(b.symbol),
            normalizeSearchText(b.name),
            queryNorm,
          ) -
          scoreStockMatch(
            normalizeSearchText(a.symbol),
            normalizeSearchText(a.name),
            queryNorm,
          );
        if (scoreDiff !== 0) return scoreDiff;
        return a.symbol.localeCompare(b.symbol, 'tr');
      })
      .slice(0, 25);
  } catch (error) {
    console.error('Error searching stocks:', error);
    return [];
  }
}

export async function getStockDetails(
  symbol: string,
): Promise<StockDetails | null> {
  if (!symbol) return null;
  try {
    const response = await fetch(
      `${BIST_API_BASE_URL}/api/bist-stock-price/${encodeURIComponent(symbol)}`,
      {method: 'GET', headers: authHeaders},
    );
    if (!response.ok) return null;
    const data = await response.json();
    const lastPrice = data.last_price || null;
    return {
      symbol: symbol.toUpperCase(),
      name: data.name || symbol.toUpperCase(),
      currentPrice: lastPrice ? parseFloat(String(lastPrice)) : null,
      currency: data.currency || 'TRY',
      priceAvailable: lastPrice !== null && lastPrice !== undefined,
    };
  } catch (error) {
    console.error('Error getting stock price:', error);
    return null;
  }
}
