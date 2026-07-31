import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';

// Disable caching for this route
export const dynamic = 'force-dynamic';
export const revalidate = 0;

const BIST_API_BASE_URL = process.env.BIST_API_URL || 'https://asset-api-three.vercel.app';
const BIST_API_KEY = process.env.BIST_API_KEY || '550e8400-e29b-41d4-a716-446655440000';
const ALTINKAYNAK_BASE_URL = 'https://static.altinkaynak.com';

/**
 * POST /api/v1/prices/bulk
 * Update prices for multiple assets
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

    const results = [];

    for (const asset of assets) {
      try {
        // Handle STOCK type with BIST API
        if (asset.type.toUpperCase() === 'STOCK') {
          try {
            console.log(`🔍 Getting BIST stock price for bulk update: ${asset.symbol}`);
            const response = await axios.get(
              `${BIST_API_BASE_URL}/api/bist-stock-price/${encodeURIComponent(asset.symbol)}`,
              {
                timeout: 5000,
                headers: {
                  'X-API-Key': BIST_API_KEY,
                  'Authorization': `Bearer ${BIST_API_KEY}`,
                  'api-key': BIST_API_KEY,
                  'Content-Type': 'application/json',
                },
              }
            );

            console.log(`📡 BIST API response for ${asset.symbol}:`, {
              status: response.status,
              last_price: response.data.last_price,
              name: response.data.name,
            });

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
          } catch (apiError: any) {
            console.error(`BIST API error for ${asset.symbol}:`, apiError.message);
            // Continue with other assets
          }
          continue; // Skip provider logic for stocks
        }

        // CASH assets don't need price updates - they're already in TRY and have no price change
        if (asset.type.toUpperCase() === 'CASH') {
          console.log(`ℹ️ Skipping CASH asset ${asset.symbol} - no price update needed`);
          continue;
        }

        // Handle GOLD, SILVER, CURRENCY types with Altinkaynak API
        const typeMap: Record<string, string> = {
          'GOLD': 'Gold',
          'SILVER': 'Gold', // Silver uses same endpoint
          'CURRENCY': 'Currency',
          'gold': 'Gold',
          'silver': 'Gold',
          'currency': 'Currency',
        };

        const apiType = typeMap[asset.type];
        if (!apiType) {
          console.warn(`Invalid asset type: ${asset.type}`);
          continue;
        }

        try {
          console.log(`🔍 Fetching ${asset.type} price for bulk update: ${asset.symbol}`);
          const response = await axios.get<Array<{
            Kod: string;
            Satis: string;
            Alis: string;
            WidgetAciklama: string;
            MobilAciklama: string;
          }>>(
            `${ALTINKAYNAK_BASE_URL}/${apiType}`,
            { timeout: 5000 }
          );

          if (!Array.isArray(response.data) || response.data.length === 0) {
            console.warn(`No price found for ${asset.type}:${asset.symbol}`);
            continue;
          }

          // Handle "GOLD" as a special case - use "HH" (Has Altın) as default
          let searchSymbol = asset.symbol.toUpperCase();
          if (asset.type.toUpperCase() === 'GOLD' && searchSymbol === 'GOLD') {
            searchSymbol = 'HH'; // Default to Has Altın (24 ayar)
            console.log(`ℹ️ "GOLD" symbol mapped to "HH" (Has Altın) for bulk update`);
          }

          const item = response.data.find((item) => item.Kod === searchSymbol);
          if (!item) {
            console.warn(`No price found for ${asset.type}:${asset.symbol}`);
            continue;
          }

          // Parse price from Altinkaynak format (e.g., "6.841,17" or "34.20")
          const parsePrice = (priceStr: string): number => {
            return parseFloat(priceStr.replace(/\./g, '').replace(',', '.'));
          };

          const priceValue = parsePrice(item.Satis);

          results.push({
            type: asset.type,
            symbol: asset.symbol,
            price: {
              value: priceValue,
              currency: 'TRY',
              timestamp: new Date().toISOString(),
            },
          });
        } catch (providerError: any) {
          console.error(`Provider error for ${asset.type}:${asset.symbol}:`, providerError.message);
          // Continue with other assets
        }
      } catch (error) {
        console.error(`Failed to fetch price for ${asset.symbol}:`, error);
      }
    }

    return NextResponse.json({
      prices: results,
      count: results.length,
      total: assets.length,
    });
  } catch (error: any) {
    console.error('Bulk price update error:', error);
    return NextResponse.json(
      {
        error: 'Failed to update prices',
        message: error.message,
      },
      { status: 500 }
    );
  }
}
