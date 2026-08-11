import { NextRequest, NextResponse } from 'next/server';
import {
  DAILY_APP_OPENS_COLLECTION,
  getAdminAuth,
  getAdminDb,
  isFirebaseAdminConfigured,
  USERS_COLLECTION,
} from '@/lib/firebase/admin';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export type DailyAppOpenRow = {
  id: string;
  date: string;
  identityType: 'user' | 'guest' | string;
  openCount: number;
  email: string | null;
  displayName: string | null;
  ipAddress: string | null;
  uid: string | null;
  platform: string | null;
};

async function requireAdmin(req: NextRequest) {
  const header = req.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }

  const decoded = await getAdminAuth().verifyIdToken(token);
  const db = getAdminDb();
  const snap = await db.collection(USERS_COLLECTION).doc(decoded.uid).get();
  if (!snap.exists || snap.data()?.role !== 'admin') {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }

  return { uid: decoded.uid };
}

function localCalendarDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shiftDateKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return localCalendarDateKey(dt);
}

/**
 * GET /api/admin/app-opens?from=YYYY-MM-DD&to=YYYY-MM-DD
 * Admin-only. Returns daily open rows sorted by openCount descending.
 */
export async function GET(req: NextRequest) {
  try {
    if (!isFirebaseAdminConfigured()) {
      return NextResponse.json(
        { error: 'Analytics backend is not configured' },
        { status: 503 },
      );
    }

    const gate = await requireAdmin(req);
    if ('error' in gate && gate.error) return gate.error;

    const { searchParams } = new URL(req.url);
    const today = localCalendarDateKey();
    let from =
      typeof searchParams.get('from') === 'string' &&
      DATE_RE.test(searchParams.get('from')!)
        ? searchParams.get('from')!
        : shiftDateKey(today, -6);
    let to =
      typeof searchParams.get('to') === 'string' &&
      DATE_RE.test(searchParams.get('to')!)
        ? searchParams.get('to')!
        : today;

    if (from > to) {
      const tmp = from;
      from = to;
      to = tmp;
    }

    const snapshot = await getAdminDb()
      .collection(DAILY_APP_OPENS_COLLECTION)
      .where('date', '>=', from)
      .where('date', '<=', to)
      .get();

    const opens: DailyAppOpenRow[] = snapshot.docs.map(doc => {
      const data = doc.data() as Record<string, unknown>;
      const countRaw = data.openCount;
      const openCount =
        typeof countRaw === 'number' && Number.isFinite(countRaw)
          ? countRaw
          : Number(countRaw) || 0;
      return {
        id: doc.id,
        date: String(data.date || ''),
        identityType: String(data.identityType || 'guest'),
        openCount,
        email: typeof data.email === 'string' && data.email ? data.email : null,
        displayName:
          typeof data.displayName === 'string' && data.displayName
            ? data.displayName
            : null,
        ipAddress:
          typeof data.ipAddress === 'string' && data.ipAddress
            ? data.ipAddress
            : null,
        uid: typeof data.uid === 'string' && data.uid ? data.uid : null,
        platform:
          typeof data.platform === 'string' && data.platform
            ? data.platform
            : null,
      };
    });

    opens.sort((a, b) => {
      if (b.openCount !== a.openCount) return b.openCount - a.openCount;
      return b.date.localeCompare(a.date);
    });

    const totalOpens = opens.reduce((sum, row) => sum + row.openCount, 0);

    return NextResponse.json({
      from,
      to,
      totalOpens,
      count: opens.length,
      opens,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Failed to load app opens';
    console.error('GET /api/admin/app-opens', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
