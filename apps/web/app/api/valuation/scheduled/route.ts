import { NextRequest, NextResponse } from 'next/server';
import { getAdminAuth } from '@/lib/firebase/admin';
import { runScheduledValuationForUser } from '@/lib/scheduled-valuation';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 60;

/**
 * POST /api/valuation/scheduled
 * Auth required. Values the user's cloud portfolio, consumes 1 daily quota,
 * persists lastValuationTotalTRY, returns notification copy + delta.
 */
export async function POST(req: NextRequest) {
  try {
    const header = req.headers.get('authorization') || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const decoded = await getAdminAuth().verifyIdToken(token);
    const body = await req.json().catch(() => ({}));
    const locale = body?.locale === 'en' ? 'en' : 'tr';

    const result = await runScheduledValuationForUser(decoded.uid, { locale });
    if (!result.ok) {
      const status =
        result.code === 'quota_exceeded'
          ? 429
          : result.code === 'not_approved' || result.code === 'not_eligible'
            ? 403
            : result.code === 'no_assets'
              ? 404
              : 400;
      return NextResponse.json(result, { status });
    }

    return NextResponse.json(result);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Valuation failed';
    console.error('POST /api/valuation/scheduled', error);
    return NextResponse.json({ ok: false, code: 'error', message }, { status: 500 });
  }
}
