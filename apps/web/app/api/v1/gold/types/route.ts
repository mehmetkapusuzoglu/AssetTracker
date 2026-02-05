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
 * GET /api/v1/gold/types
 * Get all gold types from Altinkaynak API
 */
export async function GET(request: NextRequest) {
  try {
    console.log('🔍 Fetching gold types from Altinkaynak...');

    const response = await axios.get<AltinkaynakGoldItem[]>(
      `${ALTINKAYNAK_BASE_URL}/Gold`,
      { timeout: 5000 }
    );

    if (!Array.isArray(response.data) || response.data.length === 0) {
      return NextResponse.json(
        {
          error: 'No gold types found',
        },
        { status: 404 }
      );
    }

    // Parse price from Altinkaynak format (e.g., "6.841,17")
    const parsePrice = (priceStr: string): number => {
      return parseFloat(priceStr.replace(/\./g, '').replace(',', '.'));
    };

    // Map to our format
    const goldTypes: GoldType[] = response.data.map((item) => ({
      kod: item.Kod,
      widgetAciklama: item.WidgetAciklama,
      mobilAciklama: item.MobilAciklama,
      satis: item.Satis,
      satisNumeric: parsePrice(item.Satis),
      alis: item.Alis,
      alisNumeric: parsePrice(item.Alis),
    }));

    console.log(`✅ Found ${goldTypes.length} gold types`);

    return NextResponse.json({
      goldTypes,
    });
  } catch (error: any) {
    console.error('❌ Error fetching gold types:', error);
    return NextResponse.json(
      {
        error: 'Failed to fetch gold types',
        message: error.message,
      },
      { status: 500 }
    );
  }
}
