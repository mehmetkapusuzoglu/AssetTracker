import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';

// Disable caching for this route
export const dynamic = 'force-dynamic';
export const revalidate = 0;

const ALTINKAYNAK_BASE_URL = 'https://static.altinkaynak.com';

interface AltinkaynakCurrencyItem {
  Id: number;
  Alis: string; // Buy price
  Satis: string; // Sell price
  Kod: string; // Currency code (USD, EUR, etc.)
  Aciklama: string;
  MobilAciklama: string;
  GuncellenmeZamani: string; // Update time
  Main: boolean;
  DataGroup: number;
  WebGroup: number | null;
  WidgetAciklama: string;
  Change: number; // Percentage change
}

export interface CurrencyType {
  kod: string;
  widgetAciklama: string;
  aciklama: string;
  mobilAciklama: string;
  satis: string; // Price as string (e.g., "34.20")
  satisNumeric: number; // Parsed price
  alis: string;
  alisNumeric: number;
}

/**
 * GET /api/v1/currency/details
 * Get currency details by code
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const kod = searchParams.get('kod');

    if (!kod || typeof kod !== 'string') {
      return NextResponse.json(
        {
          error: 'Kod parameter is required',
        },
        { status: 400 }
      );
    }

    console.log(`🔍 Fetching currency details for code: ${kod}`);

    const response = await axios.get<AltinkaynakCurrencyItem[]>(
      `${ALTINKAYNAK_BASE_URL}/Currency`,
      { timeout: 5000 }
    );

    if (!Array.isArray(response.data) || response.data.length === 0) {
      return NextResponse.json(
        {
          error: 'No currency data found',
        },
        { status: 404 }
      );
    }

    const item = response.data.find((item) => item.Kod === kod.toUpperCase());

    if (!item) {
      return NextResponse.json(
        {
          error: `Currency with code ${kod} not found`,
        },
        { status: 404 }
      );
    }

    // Parse price from Altinkaynak format (e.g., "34.20")
    const parsePrice = (priceStr: string): number => {
      return parseFloat(priceStr.replace(/\./g, '').replace(',', '.'));
    };

    const currencyDetails: CurrencyType = {
      kod: item.Kod,
      widgetAciklama: item.WidgetAciklama,
      aciklama: item.Aciklama,
      mobilAciklama: item.MobilAciklama,
      satis: item.Satis,
      satisNumeric: parsePrice(item.Satis),
      alis: item.Alis,
      alisNumeric: parsePrice(item.Alis),
    };

    console.log(`✅ Found currency details for ${kod}:`, currencyDetails);

    return NextResponse.json(currencyDetails);
  } catch (error: any) {
    console.error('❌ Error fetching currency details:', error);
    return NextResponse.json(
      {
        error: 'Failed to fetch currency details',
        message: error.message,
      },
      { status: 500 }
    );
  }
}
