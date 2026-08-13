import { NextResponse } from 'next/server';
import axios from 'axios';
import {
  mapSilverType,
  pickDefaultSilverItem,
  type AltinKaynakItem,
} from '@/lib/altinkaynak-silver';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const ALTINKAYNAK_BASE_URL = 'https://static.altinkaynak.com';

/**
 * GET /api/v1/silver
 * Default silver quote (gram / Kod AG) from the Altın Kaynak Gold feed.
 */
export async function GET() {
  try {
    const response = await axios.get<AltinKaynakItem[]>(
      `${ALTINKAYNAK_BASE_URL}/Gold`,
      { timeout: 8000 },
    );
    const list = Array.isArray(response.data) ? response.data : [];
    const item = pickDefaultSilverItem(list);
    if (!item) {
      return NextResponse.json({ error: 'Silver data not found' }, { status: 404 });
    }
    return NextResponse.json({ silver: mapSilverType(item) });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('GET /api/v1/silver', error);
    return NextResponse.json(
      { error: 'Failed to fetch silver data', message },
      { status: 500 },
    );
  }
}
