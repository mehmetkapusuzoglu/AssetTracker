import axios from 'axios';
import { resolveSilverSearchKod, type AltinKaynakItem } from '@/lib/altinkaynak-silver';
import { fetchCryptoQuotedPrice, fetchFundQuotedPrice } from '@/lib/server-market-prices';

const BIST_API_BASE_URL = process.env.BIST_API_URL || 'https://asset-api-three.vercel.app';
const BIST_API_KEY = process.env.BIST_API_KEY || '550e8400-e29b-41d4-a716-446655440000';
const ALTINKAYNAK_BASE_URL = 'https://static.altinkaynak.com';

export type BulkAsset = { type: string; symbol: string };

export type BulkPrice = {
  type: string;
  symbol: string;
  price: { value: number; buyValue: number; currency: string; timestamp: string };
};

type AltinItem = AltinKaynakItem;

const parseAltinPrice = (priceStr: string): number =>
  parseFloat(priceStr.replace(/\./g, '').replace(',', '.'));

function priceKey(type: string, symbol: string): string {
  return `${type.toUpperCase()}:${symbol.toUpperCase()}`;
}

function quoted(
  asset: BulkAsset,
  value: number,
  currency: string,
  buyValue?: number,
): BulkPrice {
  return {
    type: asset.type,
    symbol: asset.symbol,
    price: {
      value,
      buyValue: buyValue ?? value,
      currency,
      timestamp: new Date().toISOString(),
    },
  };
}

async function fetchStockPrices(stocks: BulkAsset[]): Promise<BulkPrice[]> {
  const quotes = await Promise.all(
    stocks.map(async (asset) => {
      try {
        const response = await axios.get(
          `${BIST_API_BASE_URL}/api/bist-stock-price/${encodeURIComponent(asset.symbol)}`,
          {
            timeout: 5000,
            headers: {
              'X-API-Key': BIST_API_KEY,
              Authorization: `Bearer ${BIST_API_KEY}`,
              'api-key': BIST_API_KEY,
              'Content-Type': 'application/json',
            },
          },
        );
        const lastPrice = response.data.last_price;
        if (!lastPrice) return null;
        return quoted(asset, parseFloat(String(lastPrice)), response.data.currency || 'TRY');
      } catch {
        return null;
      }
    }),
  );
  return quotes.filter((row): row is BulkPrice => row != null);
}

async function fetchMetalPrices(golds: BulkAsset[], silvers: BulkAsset[]): Promise<BulkPrice[]> {
  if (golds.length === 0 && silvers.length === 0) return [];
  try {
    const response = await axios.get<AltinItem[]>(`${ALTINKAYNAK_BASE_URL}/Gold`, {
      timeout: 5000,
    });
    const list = Array.isArray(response.data) ? response.data : [];
    const results: BulkPrice[] = [];
    for (const asset of [...golds, ...silvers]) {
      let searchSymbol = asset.symbol.toUpperCase();
      if (asset.type.toUpperCase() === 'GOLD' && searchSymbol === 'GOLD') {
        searchSymbol = 'HH';
      }
      if (asset.type.toUpperCase() === 'SILVER') {
        searchSymbol = resolveSilverSearchKod(asset.symbol, list);
      }
      const item = list.find((row) => row.Kod === searchSymbol);
      if (!item) continue;
      const sell = parseAltinPrice(item.Satis);
      const buy = parseAltinPrice(item.Alis);
      results.push(quoted(asset, sell, 'TRY', buy > 0 ? buy : sell));
    }
    return results;
  } catch {
    return [];
  }
}

async function fetchFxPrices(currencies: BulkAsset[]): Promise<BulkPrice[]> {
  const results: BulkPrice[] = [];
  const tryCash = currencies.filter((a) => a.symbol.toUpperCase() === 'TRY');
  const fxAssets = currencies.filter((a) => a.symbol.toUpperCase() !== 'TRY');
  for (const asset of tryCash) {
    results.push(quoted(asset, 1, 'TRY'));
  }
  if (fxAssets.length === 0) return results;
  try {
    const response = await axios.get<AltinItem[]>(`${ALTINKAYNAK_BASE_URL}/Currency`, {
      timeout: 5000,
    });
    const list = Array.isArray(response.data) ? response.data : [];
    for (const asset of fxAssets) {
      const item = list.find((row) => row.Kod === asset.symbol.toUpperCase());
      if (!item) continue;
      const sell = parseAltinPrice(item.Satis);
      const buy = parseAltinPrice(item.Alis);
      results.push(quoted(asset, sell, 'TRY', buy > 0 ? buy : sell));
    }
  } catch {
    // ignore
  }
  return results;
}

async function fetchFundPrices(funds: BulkAsset[]): Promise<BulkPrice[]> {
  const quotes = await Promise.all(
    funds.map(async (asset) => {
      const price = await fetchFundQuotedPrice(asset.symbol);
      if (!price) return null;
      return quoted(asset, price.value, price.currency);
    }),
  );
  return quotes.filter((row): row is BulkPrice => row != null);
}

async function fetchCryptoPrices(cryptos: BulkAsset[]): Promise<BulkPrice[]> {
  const quotes = await Promise.all(
    cryptos.map(async (asset) => {
      const price = await fetchCryptoQuotedPrice(asset.symbol);
      if (!price) return null;
      return quoted(asset, price.value, price.currency);
    }),
  );
  return quotes.filter((row): row is BulkPrice => row != null);
}

/** Shared market price fetch used by /api/v1/prices/bulk and scheduled valuation. */
export async function fetchBulkMarketPrices(
  assets: BulkAsset[],
): Promise<{ prices: BulkPrice[]; unique: number }> {
  const unique: BulkAsset[] = [];
  const seen = new Set<string>();
  for (const asset of assets) {
    if (!asset?.type || !asset?.symbol) continue;
    const key = priceKey(asset.type, asset.symbol);
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push({ type: String(asset.type), symbol: String(asset.symbol) });
  }

  const stocks = unique.filter((a) => a.type.toUpperCase() === 'STOCK');
  const golds = unique.filter((a) => a.type.toUpperCase() === 'GOLD');
  const silvers = unique.filter((a) => a.type.toUpperCase() === 'SILVER');
  const currencies = unique.filter((a) => {
    const type = a.type.toUpperCase();
    return type === 'CURRENCY' || type === 'CASH';
  });
  const funds = unique.filter((a) => a.type.toUpperCase() === 'FUND');
  const cryptos = unique.filter((a) => a.type.toUpperCase() === 'CRYPTO');

  const buckets = await Promise.all([
    fetchStockPrices(stocks),
    fetchMetalPrices(golds, silvers),
    fetchFxPrices(currencies),
    fetchFundPrices(funds),
    fetchCryptoPrices(cryptos),
  ]);

  return { prices: buckets.flat(), unique: unique.length };
}

export async function loadTryPivotRates(): Promise<Map<string, number>> {
  const rates = new Map<string, number>();
  rates.set('TRY_TRY', 1);
  try {
    const response = await axios.get<AltinItem[]>(`${ALTINKAYNAK_BASE_URL}/Currency`, {
      timeout: 5000,
    });
    const list = Array.isArray(response.data) ? response.data : [];
    for (const item of list) {
      const price = parseAltinPrice(item.Satis);
      if (price > 0) {
        rates.set(`${item.Kod}_TRY`, price);
        rates.set(`TRY_${item.Kod}`, 1 / price);
      }
    }
  } catch {
    // keep TRY_TRY only
  }
  return rates;
}

export function convertToTry(
  amount: number,
  fromCurrency: string,
  rates: Map<string, number>,
): number {
  const from = (fromCurrency || 'TRY').toUpperCase();
  if (from === 'TRY') return amount;
  const rate = rates.get(`${from}_TRY`);
  if (rate) return amount * rate;
  return amount;
}
