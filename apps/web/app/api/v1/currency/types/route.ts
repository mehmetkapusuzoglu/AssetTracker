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
 * GET /api/v1/currency/types
 * Get all currency types from Altinkaynak API
 */
export async function GET(request: NextRequest) {
  try {
    console.log('🔍 Fetching currency types from Altinkaynak...');

    const response = await axios.get<AltinkaynakCurrencyItem[]>(
      `${ALTINKAYNAK_BASE_URL}/Currency`,
      { timeout: 5000 }
    );

    if (!Array.isArray(response.data) || response.data.length === 0) {
      return NextResponse.json(
        {
          error: 'No currency types found',
        },
        { status: 404 }
      );
    }

    // Parse price from Altinkaynak format (e.g., "34.20")
    const parsePrice = (priceStr: string): number => {
      return parseFloat(priceStr.replace(/\./g, '').replace(',', '.'));
    };

    // Map to our format
    const currencyTypes: CurrencyType[] = response.data.map((item) => ({
      kod: item.Kod,
      widgetAciklama: item.WidgetAciklama,
      aciklama: item.Aciklama,
      mobilAciklama: item.MobilAciklama,
      satis: item.Satis,
      satisNumeric: parsePrice(item.Satis),
      alis: item.Alis,
      alisNumeric: parsePrice(item.Alis),
    }));

    console.log(`✅ Found ${currencyTypes.length} currency types`);

    return NextResponse.json({
      currencyTypes,
    });
  } catch (error: any) {
    console.error('❌ Error fetching currency types:', error);
    return NextResponse.json(
      {
        error: 'Failed to fetch currency types',
        message: error.message,
      },
      { status: 500 }
    );
  }
}
