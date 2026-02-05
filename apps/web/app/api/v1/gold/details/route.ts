import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';

// Disable caching for this route
export const dynamic = 'force-dynamic';
export const revalidate = 0;

const ALTINKAYNAK_BASE_URL = 'https://static.altinkaynak.com';

interface AltinkaynakGoldItem {
  Id: number;
  Alis: string; // Buy price
  Satis: string; // Sell price
  Kod: string; // Code (HH, CH, GA, etc.)
  Aciklama: string;
  MobilAciklama: string;
  GuncellenmeZamani: string; // Update time
  Main: boolean;
  DataGroup: number;
  WebGroup: number | null;
  WidgetAciklama: string;
  Change: number; // Percentage change
}

export interface GoldType {
  kod: string;
  widgetAciklama: string;
  mobilAciklama: string;
  satis: string; // Price as string (e.g., "6.841,17")
  satisNumeric: number; // Parsed price
  alis: string;
  alisNumeric: number;
}

/**
 * GET /api/v1/gold/details
 * Get gold details by code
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

    console.log(`🔍 Fetching gold details for code: ${kod}`);

    const response = await axios.get<AltinkaynakGoldItem[]>(
      `${ALTINKAYNAK_BASE_URL}/Gold`,
      { timeout: 5000 }
    );

    if (!Array.isArray(response.data) || response.data.length === 0) {
      return NextResponse.json(
        {
          error: 'No gold data found',
        },
        { status: 404 }
      );
    }

    // Handle "GOLD" as a special case - use "HH" (Has Altın) as default
    let searchCode = kod.toUpperCase();
    if (searchCode === 'GOLD') {
      searchCode = 'HH'; // Default to Has Altın (24 ayar)
      console.log(`ℹ️ "GOLD" code mapped to "HH" (Has Altın)`);
    }

    const item = response.data.find((item) => item.Kod === searchCode);

    if (!item) {
      return NextResponse.json(
        {
          error: `Gold type with code ${kod} not found`,
        },
        { status: 404 }
      );
    }

    // Parse price from Altinkaynak format (e.g., "6.841,17")
    const parsePrice = (priceStr: string): number => {
      return parseFloat(priceStr.replace(/\./g, '').replace(',', '.'));
    };

    const goldDetails: GoldType = {
      kod: item.Kod,
      widgetAciklama: item.WidgetAciklama,
      mobilAciklama: item.MobilAciklama,
      satis: item.Satis,
      satisNumeric: parsePrice(item.Satis),
      alis: item.Alis,
      alisNumeric: parsePrice(item.Alis),
    };

    console.log(`✅ Found gold details for ${kod}:`, goldDetails);

    return NextResponse.json(goldDetails);
  } catch (error: any) {
    console.error('❌ Error fetching gold details:', error);
    return NextResponse.json(
      {
        error: 'Failed to fetch gold details',
        message: error.message,
      },
      { status: 500 }
    );
  }
}
