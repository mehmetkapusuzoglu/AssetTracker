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
 * GET /api/v1/exchange-rates
 * Get exchange rate between two currencies
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const from = searchParams.get('from');
    const to = searchParams.get('to');

    if (!from || !to) {
      return NextResponse.json(
        {
          error: 'Missing required parameters: from and to',
        },
        { status: 400 }
      );
    }

    console.log(`🔍 Fetching exchange rate: ${from} -> ${to}`);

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

    // Find currencies
    const fromCurrency = response.data.find((item) => item.Kod === from.toUpperCase());
    const toCurrency = response.data.find((item) => item.Kod === to.toUpperCase());

    if (!fromCurrency || !toCurrency) {
      return NextResponse.json(
        {
          error: `Currency not found: ${!fromCurrency ? from : to}`,
        },
        { status: 404 }
      );
    }

    // Calculate rate: from -> to
    // If both are TRY, rate is 1
    if (from.toUpperCase() === 'TRY' && to.toUpperCase() === 'TRY') {
      return NextResponse.json({
        from: 'TRY',
        to: 'TRY',
        rate: 1,
        timestamp: new Date().toISOString(),
      });
    }

    // If from is TRY, rate is 1 / toCurrency price
    if (from.toUpperCase() === 'TRY') {
      const toPrice = parsePrice(toCurrency.Satis);
      return NextResponse.json({
        from: 'TRY',
        to: to.toUpperCase(),
        rate: 1 / toPrice,
        timestamp: new Date().toISOString(),
      });
    }

    // If to is TRY, rate is fromCurrency price
    if (to.toUpperCase() === 'TRY') {
      const fromPrice = parsePrice(fromCurrency.Satis);
      return NextResponse.json({
        from: from.toUpperCase(),
        to: 'TRY',
        rate: fromPrice,
        timestamp: new Date().toISOString(),
      });
    }

    // Both are foreign currencies: convert via TRY
    const fromPrice = parsePrice(fromCurrency.Satis);
    const toPrice = parsePrice(toCurrency.Satis);
    const rate = fromPrice / toPrice;

    return NextResponse.json({
      from: from.toUpperCase(),
      to: to.toUpperCase(),
      rate,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('Exchange rate controller error:', error);
    return NextResponse.json(
      {
        error: 'Failed to fetch exchange rate',
        message: error.message,
      },
      { status: 500 }
    );
  }
}
