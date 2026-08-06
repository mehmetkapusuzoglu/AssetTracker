import { NextRequest, NextResponse } from 'next/server';
import { getAdminAuth, getAdminDb, USERS_COLLECTION } from '@/lib/firebase/admin';
import type { UserProfile, UserRole, UserStatus } from '@/lib/firebase/types';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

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

function toIso(value: unknown): string | undefined {
  if (!value) return undefined;
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value !== null && 'toDate' in value) {
    try {
      return (value as { toDate: () => Date }).toDate().toISOString();
    } catch {
      return undefined;
    }
  }
  return undefined;
}

function serializeUser(uid: string, data: Record<string, unknown>): UserProfile {
  return {
    uid,
    email: String(data.email || ''),
    displayName: String(data.displayName || ''),
    role: (data.role as UserRole) || 'user',
    status: (data.status as UserStatus) || 'pending',
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
    lastPriceRefreshAt: toIso(data.lastPriceRefreshAt) || null,
  };
}

export async function GET(req: NextRequest) {
  try {
    const gate = await requireAdmin(req);
    if ('error' in gate && gate.error) return gate.error;

    const db = getAdminDb();
    let snapshot;
    try {
      snapshot = await db.collection(USERS_COLLECTION).orderBy('createdAt', 'desc').get();
    } catch {
      snapshot = await db.collection(USERS_COLLECTION).get();
    }
    const users = snapshot.docs.map((d) => serializeUser(d.id, d.data() as Record<string, unknown>));
    users.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    return NextResponse.json({ users });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to list users';
    console.error('GET /api/admin/users', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
