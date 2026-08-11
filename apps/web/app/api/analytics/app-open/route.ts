import { NextRequest, NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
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

function clientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = req.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp.slice(0, 64);
  return 'unknown';
}

function sanitizeDocPart(value: string): string {
  return value.replace(/[^a-zA-Z0-9@_.:-]/g, '_').slice(0, 120);
}

function localCalendarDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * POST /api/analytics/app-open
 * Auth optional. Logged-in users recorded by uid (+ email/displayName);
 * guests by server-derived IP. Same identity + date increments openCount.
 */
export async function POST(req: NextRequest) {
  try {
    if (!isFirebaseAdminConfigured()) {
      return NextResponse.json(
        { error: 'Analytics backend is not configured' },
        { status: 503 },
      );
    }

    const body = await req.json().catch(() => ({}));
    const date =
      typeof body?.date === 'string' && DATE_RE.test(body.date.trim())
        ? body.date.trim()
        : localCalendarDateKey();
    const platform =
      body?.platform === 'mobile' || body?.platform === 'web'
        ? body.platform
        : 'unknown';

    const header = req.headers.get('authorization') || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';

    let identityType: 'user' | 'guest' = 'guest';
    let docId: string;
    let payload: Record<string, unknown> = {
      date,
      platform,
      openCount: FieldValue.increment(1),
      updatedAt: FieldValue.serverTimestamp(),
    };

    if (token) {
      try {
        const decoded = await getAdminAuth().verifyIdToken(token);
        identityType = 'user';
        const uid = decoded.uid;
        docId = `u_${sanitizeDocPart(uid)}_${date}`;

        let email = String(decoded.email || '').trim();
        let displayName = String(decoded.name || '').trim();

        try {
          const profileSnap = await getAdminDb()
            .collection(USERS_COLLECTION)
            .doc(uid)
            .get();
          if (profileSnap.exists) {
            const data = profileSnap.data() as Record<string, unknown>;
            if (typeof data.email === 'string' && data.email.trim()) {
              email = data.email.trim();
            }
            if (typeof data.displayName === 'string' && data.displayName.trim()) {
              displayName = data.displayName.trim();
            }
          }
        } catch {
          // Profile lookup is best-effort; token claims still work.
        }

        payload = {
          ...payload,
          identityType,
          uid,
          email,
          displayName,
        };
      } catch {
        // Invalid token → treat as guest by IP (do not fail the open).
        identityType = 'guest';
        const ip = clientIp(req);
        docId = `g_${sanitizeDocPart(ip)}_${date}`;
        payload = {
          ...payload,
          identityType,
          ipAddress: ip,
        };
      }
    } else {
      const ip = clientIp(req);
      docId = `g_${sanitizeDocPart(ip)}_${date}`;
      payload = {
        ...payload,
        identityType,
        ipAddress: ip,
      };
    }

    const ref = getAdminDb().collection(DAILY_APP_OPENS_COLLECTION).doc(docId!);
    const existing = await ref.get();
    if (!existing.exists) {
      payload.createdAt = FieldValue.serverTimestamp();
    }

    await ref.set(payload, { merge: true });

    const next = await ref.get();
    const openCount =
      typeof next.data()?.openCount === 'number' ? next.data()!.openCount : null;

    return NextResponse.json({
      ok: true,
      date,
      identityType,
      openCount,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Failed to record app open';
    console.error('POST /api/analytics/app-open', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
