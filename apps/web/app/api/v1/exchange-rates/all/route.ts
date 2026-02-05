import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';

// Disable caching for this route
export const dynamic = 'force-dynamic';
export const revalidate = 0;

const ALTINKAYNAK_BASE_URL = 'https://static.altinkaynak.com';

interface AltinkaynakCurrencyItem {
  Kod: string;
  Satis: string;
  Alis: string;
}

/**
 * Parse price from Altinkaynak format (e.g., "34.20")
 */
function parsePrice(priceStr: string): number {
  return parseFloat(priceStr.replace(/\./g, '').replace(',', '.'));
}

/**
 * GET /api/v1/exchange-rates/all
 * Get all exchange rates for a base currency
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const base = searchParams.get('base') || 'TRY';

    console.log(`🔍 Fetching all exchange rates for base: ${base}`);

    // Fetch currency data from Altinkaynak
    const response = await axios.get<AltinkaynakCurrencyItem[]>(
      `${ALTINKAYNAK_BASE_URL}/Currency`,
      { timeout: 5000 }
    );

    if (!Array.isArray(response.data) || response.data.length === 0) {
      return NextResponse.json(
        {
          error: 'Currency data not found',
        },
        { status: 404 }
      );
    }

    const rates: Record<string, number> = {};

    if (base.toUpperCase() === 'TRY') {
      // Base is TRY: rates are 1 / currency price
      response.data.forEach((item) => {
        const price = parsePrice(item.Satis);
        if (price > 0) {
          rates[`${item.Kod}_TRY`] = price; // e.g., USD_TRY = 34.20
          rates[`TRY_${item.Kod}`] = 1 / price; // e.g., TRY_USD = 1/34.20
        }
      });
      // Add TRY_TRY = 1
      rates['TRY_TRY'] = 1;
    } else {
      // Base is a foreign currency: convert all via TRY
      const baseCurrency = response.data.find((item) => item.Kod === base.toUpperCase());
      if (!baseCurrency) {
        return NextResponse.json(
          {
            error: `Base currency not found: ${base}`,
          },
          { status: 404 }
        );
      }

      const basePrice = parsePrice(baseCurrency.Satis);

      response.data.forEach((item) => {
        if (item.Kod === base.toUpperCase()) {
          rates[`${base.toUpperCase()}_${base.toUpperCase()}`] = 1;
        } else {
          const itemPrice = parsePrice(item.Satis);
          const rate = basePrice / itemPrice;
          rates[`${base.toUpperCase()}_${item.Kod}`] = rate;
          rates[`${item.Kod}_${base.toUpperCase()}`] = 1 / rate;
        }
      });

      // Add TRY rates
      rates[`${base.toUpperCase()}_TRY`] = basePrice;
      rates[`TRY_${base.toUpperCase()}`] = 1 / basePrice;
    }

    return NextResponse.json({
      base: base.toUpperCase(),
      rates,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('Exchange rate controller error:', error);
    return NextResponse.json(
      {
        error: 'Failed to fetch exchange rates',
        message: error.message,
      },
      { status: 500 }
    );
  }
}
