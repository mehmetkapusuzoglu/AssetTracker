import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';
import { resolveSilverSearchKod, type AltinKaynakItem } from '@/lib/altinkaynak-silver';
import { fetchCryptoQuotedPrice, fetchFundQuotedPrice } from '@/lib/server-market-prices';

// Disable caching for this route
export const dynamic = 'force-dynamic';
export const revalidate = 0;

const BIST_API_BASE_URL = process.env.BIST_API_URL || 'https://asset-api-three.vercel.app';
const BIST_API_KEY = process.env.BIST_API_KEY || '550e8400-e29b-41d4-a716-446655440000';
const ALTINKAYNAK_BASE_URL = 'https://static.altinkaynak.com';

/**
 * GET /api/v1/prices/current
 * Get current price for an asset
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const symbol = searchParams.get('symbol');

    if (!type || !symbol) {
      return NextResponse.json(
        {
          error: 'Missing required parameters: type and symbol',
        },
        { status: 400 }
      );
    }

    // Handle STOCK type with BIST API
    if (type.toUpperCase() === 'STOCK') {
      try {
        console.log(`🔍 Getting BIST stock price for: ${symbol}`);
        const response = await axios.get(
          `${BIST_API_BASE_URL}/api/bist-stock-price/${encodeURIComponent(symbol)}`,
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

        console.log(`📡 BIST API response:`, {
          status: response.status,
          last_price: response.data.last_price,
          name: response.data.name,
        });

        const lastPrice = response.data.last_price;
        if (!lastPrice) {
          return NextResponse.json(
            {
              error: 'Price not found',
              type,
              symbol,
            },
            { status: 404 }
          );
        }

        return NextResponse.json({
          type,
          symbol,
          price: {
            value: parseFloat(String(lastPrice)),
            currency: response.data.currency || 'TRY',
            timestamp: new Date().toISOString(),
          },
        });
      } catch (apiError: any) {
        console.error(`❌ BIST API error for ${symbol}:`, apiError);
        return NextResponse.json(
          {
            error: 'Price not found',
            type,
            symbol,
          },
          { status: 404 }
        );
      }
    }

    if (type.toUpperCase() === 'FUND') {
      const fundPrice = await fetchFundQuotedPrice(symbol);
      if (!fundPrice) {
        return NextResponse.json(
          {
            error: 'Price not found',
            type,
            symbol,
          },
          { status: 404 }
        );
      }
      return NextResponse.json({
        type,
        symbol,
        price: {
          value: fundPrice.value,
          currency: fundPrice.currency,
          timestamp: new Date().toISOString(),
        },
      });
    }

    if (type.toUpperCase() === 'CRYPTO') {
      const cryptoPrice = await fetchCryptoQuotedPrice(symbol);
      if (!cryptoPrice) {
        return NextResponse.json(
          {
            error: 'Price not found',
            type,
            symbol,
          },
          { status: 404 }
        );
      }
      return NextResponse.json({
        type,
        symbol,
        price: {
          value: cryptoPrice.value,
          currency: cryptoPrice.currency,
          timestamp: new Date().toISOString(),
        },
      });
    }

    if (
      (type.toUpperCase() === 'CASH' || type.toUpperCase() === 'CURRENCY') &&
      symbol.toUpperCase() === 'TRY'
    ) {
      return NextResponse.json({
        type,
        symbol,
        price: {
          value: 1,
          currency: 'TRY',
          timestamp: new Date().toISOString(),
        },
      });
    }

    // Handle GOLD, SILVER, CURRENCY types with Altinkaynak API
    const typeMap: Record<string, string> = {
      'GOLD': 'Gold',
      'SILVER': 'Gold', // Silver uses same endpoint
      'CURRENCY': 'Currency',
      'CASH': 'Currency', // Cash uses currency endpoint
      'gold': 'Gold',
      'silver': 'Gold',
      'currency': 'Currency',
      'cash': 'Currency',
    };

    const apiType = typeMap[type];
    if (!apiType) {
      return NextResponse.json(
        {
          error: `Invalid asset type: ${type}`,
        },
        { status: 400 }
      );
    }

    try {
      console.log(`🔍 Fetching ${type} price for: ${symbol}`);
      const response = await axios.get<AltinKaynakItem[]>(
        `${ALTINKAYNAK_BASE_URL}/${apiType}`,
        { timeout: 5000 }
      );

      if (!Array.isArray(response.data) || response.data.length === 0) {
        return NextResponse.json(
          {
            error: 'Price not found',
            type,
            symbol,
          },
          { status: 404 }
        );
      }

      // Handle "GOLD" as a special case - use "HH" (Has Altın) as default
      let searchSymbol = symbol.toUpperCase();
      if (type.toUpperCase() === 'GOLD' && searchSymbol === 'GOLD') {
        searchSymbol = 'HH'; // Default to Has Altın (24 ayar)
        console.log(`ℹ️ "GOLD" symbol mapped to "HH" (Has Altın)`);
      }
      if (type.toUpperCase() === 'SILVER') {
        searchSymbol = resolveSilverSearchKod(symbol, response.data);
      }
      if (searchSymbol === 'TRY') {
        return NextResponse.json({
          type,
          symbol,
          price: {
            value: 1,
            currency: 'TRY',
            timestamp: new Date().toISOString(),
          },
        });
      }

      const item = response.data.find((row) => row.Kod === searchSymbol);
      if (!item) {
        return NextResponse.json(
          {
            error: 'Price not found',
            type,
            symbol,
          },
          { status: 404 }
        );
      }

      // Parse price from Altinkaynak format (e.g., "6.841,17" or "34.20")
      const parsePrice = (priceStr: string): number => {
        return parseFloat(priceStr.replace(/\./g, '').replace(',', '.'));
      };

      const priceValue = parsePrice(item.Satis);

      return NextResponse.json({
        type,
        symbol,
        price: {
          value: priceValue,
          currency: 'TRY',
          timestamp: new Date().toISOString(),
        },
      });
    } catch (providerError: any) {
      console.error(`Provider error for ${type}:${symbol}:`, providerError);
      return NextResponse.json(
        {
          error: 'Provider error',
          message: providerError.message,
          type,
          symbol,
        },
        { status: 500 }
      );
    }
  } catch (error: any) {
    console.error('Price controller error:', error);
    return NextResponse.json(
      {
        error: 'Failed to fetch price',
        message: error.message,
      },
      { status: 500 }
    );
  }
}
