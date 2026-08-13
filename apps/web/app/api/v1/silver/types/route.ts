import { NextResponse } from 'next/server';
import axios from 'axios';
import {
  isSilverFeedItem,
  mapSilverType,
  parseAltinPrice,
  silverLabel,
  type AltinKaynakItem,
} from '@/lib/altinkaynak-silver';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const ALTINKAYNAK_BASE_URL = 'https://static.altinkaynak.com';

/**
 * GET /api/v1/silver/types
 * Silver rows from the Altın Kaynak Gold feed.
 */
export async function GET() {
  try {
    const response = await axios.get<AltinKaynakItem[]>(
      `${ALTINKAYNAK_BASE_URL}/Gold`,
      { timeout: 8000 },
    );
    const list = Array.isArray(response.data) ? response.data : [];
    const silverTypes = list
      .filter(isSilverFeedItem)
      .filter(item => parseAltinPrice(item.Satis) > 0 && silverLabel(item))
      .map(mapSilverType);

    return NextResponse.json({ silverTypes });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('GET /api/v1/silver/types', error);
    return NextResponse.json(
      { error: 'Failed to fetch silver types', message },
      { status: 500 },
    );
  }
}
