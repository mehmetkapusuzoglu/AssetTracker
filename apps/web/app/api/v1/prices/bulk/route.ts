import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';
import { resolveSilverSearchKod, type AltinKaynakItem } from '@/lib/altinkaynak-silver';

// Disable caching for this route
export const dynamic = 'force-dynamic';
export const revalidate = 0;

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

    const results: Array<{
      type: string;
      symbol: string;
      price: { value: number; currency: string; timestamp: string };
    }> = [];

    const stocks = unique.filter((a) => a.type.toUpperCase() === 'STOCK');
    const golds = unique.filter((a) => a.type.toUpperCase() === 'GOLD');
    const silvers = unique.filter((a) => a.type.toUpperCase() === 'SILVER');
    const currencies = unique.filter((a) => a.type.toUpperCase() === 'CURRENCY');

    // STOCK: one request per unique symbol
    for (const asset of stocks) {
      try {
        console.log(`🔍 Getting BIST stock price for bulk update: ${asset.symbol}`);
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
        if (lastPrice) {
          results.push({
            type: asset.type,
            symbol: asset.symbol,
            price: {
              value: parseFloat(String(lastPrice)),
              currency: response.data.currency || 'TRY',
              timestamp: new Date().toISOString(),
            },
          });
        } else {
          console.warn(`No price found for ${asset.type}:${asset.symbol}`);
        }
      } catch (apiError: unknown) {
        const message = apiError instanceof Error ? apiError.message : String(apiError);
        console.error(`BIST API error for ${asset.symbol}:`, message);
      }
    }

    // Gold + silver share Altın Kaynak /Gold list — fetch once
    if (golds.length > 0 || silvers.length > 0) {
      try {
        console.log(
          `🔍 Fetching Altın Kaynak Gold list once for ${golds.length} gold + ${silvers.length} silver symbol(s)`
        );
        const response = await axios.get<AltinItem[]>(`${ALTINKAYNAK_BASE_URL}/Gold`, {
          timeout: 5000,
        });
        const list = Array.isArray(response.data) ? response.data : [];

        const resolveGoldSymbol = (raw: string, type: string) => {
          let searchSymbol = raw.toUpperCase();
          if (type.toUpperCase() === 'GOLD' && searchSymbol === 'GOLD') {
            searchSymbol = 'HH';
          }
          if (type.toUpperCase() === 'SILVER') {
            searchSymbol = resolveSilverSearchKod(raw, list);
          }
          return searchSymbol;
        };

        for (const asset of [...golds, ...silvers]) {
          const searchSymbol = resolveGoldSymbol(asset.symbol, asset.type);
          const item = list.find((row) => row.Kod === searchSymbol);
          if (!item) {
            console.warn(`No price found for ${asset.type}:${asset.symbol}`);
            continue;
          }
          results.push({
            type: asset.type,
            symbol: asset.symbol,
            price: {
              value: parseAltinPrice(item.Satis),
              currency: 'TRY',
              timestamp: new Date().toISOString(),
            },
          });
        }
      } catch (providerError: unknown) {
        const message =
          providerError instanceof Error ? providerError.message : String(providerError);
        console.error('Altın Kaynak Gold list error:', message);
      }
    }

    // Currency list once
    if (currencies.length > 0) {
      try {
        console.log(
          `🔍 Fetching Altın Kaynak Currency list once for ${currencies.length} symbol(s)`
        );
        const response = await axios.get<AltinItem[]>(`${ALTINKAYNAK_BASE_URL}/Currency`, {
          timeout: 5000,
        });
        const list = Array.isArray(response.data) ? response.data : [];

        for (const asset of currencies) {
          const searchSymbol = asset.symbol.toUpperCase();
          const item = list.find((row) => row.Kod === searchSymbol);
          if (!item) {
            console.warn(`No price found for ${asset.type}:${asset.symbol}`);
            continue;
          }
          results.push({
            type: asset.type,
            symbol: asset.symbol,
            price: {
              value: parseAltinPrice(item.Satis),
              currency: 'TRY',
              timestamp: new Date().toISOString(),
            },
          });
        }
      } catch (providerError: unknown) {
        const message =
          providerError instanceof Error ? providerError.message : String(providerError);
        console.error('Altın Kaynak Currency list error:', message);
      }
    }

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
