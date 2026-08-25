import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';
import { resolveSilverSearchKod, type AltinKaynakItem } from '@/lib/altinkaynak-silver';
import { fetchCryptoQuotedPrice, fetchFundQuotedPrice } from '@/lib/server-market-prices';

// Disable caching for this route
export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const maxDuration = 30;

const BIST_API_BASE_URL = process.env.BIST_API_URL || 'https://asset-api-three.vercel.app';
const BIST_API_KEY = process.env.BIST_API_KEY || '550e8400-e29b-41d4-a716-446655440000';
const ALTINKAYNAK_BASE_URL = 'https://static.altinkaynak.com';

type BulkAsset = { type: string; symbol: string };

type AltinItem = AltinKaynakItem;

const parseAltinPrice = (priceStr: string): number =>
  parseFloat(priceStr.replace(/\./g, '').replace(',', '.'));

function priceKey(type: string, symbol: string): string {
  return `${type.toUpperCase()}:${symbol.toUpperCase()}`;
}

type BulkPrice = {
  type: string;
  symbol: string;
  price: { value: number; buyValue: number; currency: string; timestamp: string };
};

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
          }
        );
        const lastPrice = response.data.last_price;
        if (!lastPrice) {
          console.warn(`No price found for ${asset.type}:${asset.symbol}`);
          return null;
        }
        return quoted(asset, parseFloat(String(lastPrice)), response.data.currency || 'TRY');
      } catch (apiError: unknown) {
        const message = apiError instanceof Error ? apiError.message : String(apiError);
        console.error(`BIST API error for ${asset.symbol}:`, message);
        return null;
      }
    })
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
      if (!item) {
        console.warn(`No price found for ${asset.type}:${asset.symbol}`);
        continue;
      }
      const sell = parseAltinPrice(item.Satis);
      const buy = parseAltinPrice(item.Alis);
      results.push(quoted(asset, sell, 'TRY', buy > 0 ? buy : sell));
    }
    return results;
  } catch (providerError: unknown) {
    const message =
      providerError instanceof Error ? providerError.message : String(providerError);
    console.error('Altın Kaynak Gold list error:', message);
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
      if (!item) {
        console.warn(`No price found for ${asset.type}:${asset.symbol}`);
        continue;
      }
      const sell = parseAltinPrice(item.Satis);
      const buy = parseAltinPrice(item.Alis);
      results.push(quoted(asset, sell, 'TRY', buy > 0 ? buy : sell));
    }
  } catch (providerError: unknown) {
    const message =
      providerError instanceof Error ? providerError.message : String(providerError);
    console.error('Altın Kaynak Currency list error:', message);
  }

  return results;
}

async function fetchFundPrices(funds: BulkAsset[]): Promise<BulkPrice[]> {
  const quotes = await Promise.all(
    funds.map(async (asset) => {
      const price = await fetchFundQuotedPrice(asset.symbol);
      if (!price) {
        console.warn(`No price found for ${asset.type}:${asset.symbol}`);
        return null;
      }
      return quoted(asset, price.value, price.currency);
    })
  );
  return quotes.filter((row): row is BulkPrice => row != null);
}

async function fetchCryptoPrices(cryptos: BulkAsset[]): Promise<BulkPrice[]> {
  const quotes = await Promise.all(
    cryptos.map(async (asset) => {
      const price = await fetchCryptoQuotedPrice(asset.symbol);
      if (!price) {
        console.warn(`No price found for ${asset.type}:${asset.symbol}`);
        return null;
      }
      return quoted(asset, price.value, price.currency);
    })
  );
  return quotes.filter((row): row is BulkPrice => row != null);
}

/**
 * POST /api/v1/prices/bulk
 * Update prices for multiple assets (deduped by type:symbol; Altın/döviz listeleri bir kez çekilir)
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { assets } = body; // Array of { type, symbol }

    if (!Array.isArray(assets)) {
      return NextResponse.json(
        {
          error: 'assets must be an array',
        },
        { status: 400 }
      );
    }

    // Unique type:symbol pairs
    const unique: BulkAsset[] = [];
    const seen = new Set<string>();
    for (const asset of assets as BulkAsset[]) {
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
    const results = buckets.flat();

    return NextResponse.json({
      prices: results,
      count: results.length,
      total: unique.length,
      requested: assets.length,
      unique: unique.length,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Bulk price update error:', error);
    return NextResponse.json(
      {
        error: 'Failed to update prices',
        message,
      },
      { status: 500 }
    );
  }
}
