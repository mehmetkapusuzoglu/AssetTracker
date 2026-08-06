import { NextRequest, NextResponse } from 'next/server';
import type { DocumentReference } from 'firebase-admin/firestore';
import {
  getAdminAuth,
  getAdminDb,
  USERS_COLLECTION,
  USER_ASSETS_COLLECTION,
} from '@/lib/firebase/admin';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type SyncAsset = {
  id: string;
  type: string;
  symbol: string;
  name: string;
  quantity: number;
  purchasePrice: number;
  purchaseCurrency: string;
  purchaseDate: string;
  currentPrice?: number;
  currentCurrency?: string;
  currentValue?: number;
  currentValueInTRY?: number;
  gain?: number;
  gainPercent?: number;
  gainInTRY?: number;
};

type BatchOp =
  | { type: 'set'; ref: DocumentReference; data: Record<string, unknown>; merge?: boolean }
  | { type: 'delete'; ref: DocumentReference };

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function sanitizeAsset(raw: unknown): SyncAsset | null {
  if (!raw || typeof raw !== 'object') return null;
  const a = raw as Record<string, unknown>;
  const id = typeof a.id === 'string' ? a.id.trim() : String(a.id ?? '').trim();
  if (!id || id.includes('/') || id.length > 128 || id.startsWith('_')) return null;

  const type = typeof a.type === 'string' ? a.type.trim() : '';
  const symbol = typeof a.symbol === 'string' ? a.symbol.trim() : '';
  const name = typeof a.name === 'string' ? a.name.trim() : '';
  const purchaseCurrency =
    typeof a.purchaseCurrency === 'string' ? a.purchaseCurrency.trim() : 'TRY';
  const purchaseDate = typeof a.purchaseDate === 'string' ? a.purchaseDate.trim() : '';

  const quantity = toFiniteNumber(a.quantity);
  const purchasePrice = toFiniteNumber(a.purchasePrice);

  if (!type || !symbol || !name || !purchaseDate) return null;
  if (quantity === null || purchasePrice === null) return null;

  const out: SyncAsset = {
    id,
    type,
    symbol,
    name,
    quantity,
    purchasePrice,
    purchaseCurrency: purchaseCurrency || 'TRY',
    purchaseDate,
  };

  const currentPrice = toFiniteNumber(a.currentPrice);
  if (currentPrice !== null) out.currentPrice = currentPrice;
  if (typeof a.currentCurrency === 'string' && a.currentCurrency.trim()) {
    out.currentCurrency = a.currentCurrency.trim();
  }
  const currentValue = toFiniteNumber(a.currentValue);
  if (currentValue !== null) out.currentValue = currentValue;
  const currentValueInTRY = toFiniteNumber(a.currentValueInTRY);
  if (currentValueInTRY !== null) out.currentValueInTRY = currentValueInTRY;
  const gain = toFiniteNumber(a.gain);
  if (gain !== null) out.gain = gain;
  const gainPercent = toFiniteNumber(a.gainPercent);
  if (gainPercent !== null) out.gainPercent = gainPercent;
  const gainInTRY = toFiniteNumber(a.gainInTRY);
  if (gainInTRY !== null) out.gainInTRY = gainInTRY;

  return out;
}

async function requireApprovedUser(req: NextRequest) {
  const header = req.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) } as const;
  }

  const decoded = await getAdminAuth().verifyIdToken(token);
  const db = getAdminDb();
  const userRef = db.collection(USERS_COLLECTION).doc(decoded.uid);
  const userSnap = await userRef.get();

  if (!userSnap.exists) {
    return {
      error: NextResponse.json({ error: 'User profile not found' }, { status: 404 }),
    } as const;
  }

  const userData = userSnap.data() as { role?: string; status?: string };
  const isAdmin = userData.role === 'admin' || decoded.admin === true;
  const isApproved = isAdmin || userData.status === 'approved';
  if (!isApproved) {
    return {
      error: NextResponse.json(
        { error: 'Portfolio sync is available only for approved users and admins' },
        { status: 403 }
      ),
    } as const;
  }

  return { decoded, db, userRef, userData } as const;
}

function firestoreDocToAsset(id: string, data: Record<string, unknown>): SyncAsset | null {
  return sanitizeAsset({ ...data, id: typeof data.id === 'string' ? data.id : id });
}

/** Pull cloud portfolio for the signed-in approved user. */
export async function GET(req: NextRequest) {
  try {
    const gate = await requireApprovedUser(req);
    if ('error' in gate) return gate.error;

    const snap = await gate.userRef.collection(USER_ASSETS_COLLECTION).get();
    const assets: SyncAsset[] = [];
    for (const doc of snap.docs) {
      if (doc.id.startsWith('_')) continue;
      const sanitized = firestoreDocToAsset(doc.id, doc.data() as Record<string, unknown>);
      if (sanitized) assets.push(sanitized);
    }

    return NextResponse.json({
      ok: true,
      assets,
      count: assets.length,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load portfolio';
    console.error('GET /api/portfolio/sync', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * Push-only: replaces users/{uid}/assets with the client's local portfolio snapshot.
 * LocalStorage remains the source of truth; this endpoint is optional cloud backup.
 */
export async function POST(req: NextRequest) {
  try {
    const gate = await requireApprovedUser(req);
    if ('error' in gate) return gate.error;
    const { userRef, db } = gate;

    const body = await req.json().catch(() => ({}));
    const rawAssets = Array.isArray(body?.assets) ? body.assets : null;
    if (!rawAssets) {
      return NextResponse.json({ error: 'assets array is required' }, { status: 400 });
    }
    if (rawAssets.length > 500) {
      return NextResponse.json({ error: 'Too many assets (max 500)' }, { status: 400 });
    }

    const assets: SyncAsset[] = [];
    const seen = new Set<string>();
    for (const item of rawAssets) {
      const sanitized = sanitizeAsset(item);
      if (!sanitized) continue;
      if (seen.has(sanitized.id)) continue;
      seen.add(sanitized.id);
      assets.push(sanitized);
    }

    const assetsCol = userRef.collection(USER_ASSETS_COLLECTION);
    const existing = await assetsCol.get();
    const incomingIds = new Set(assets.map((a) => a.id));
    const now = new Date().toISOString();

    const batchOps: BatchOp[] = [];

    for (const asset of assets) {
      batchOps.push({
        type: 'set',
        ref: assetsCol.doc(asset.id),
        data: { ...asset, syncedAt: now },
      });
    }
    for (const doc of existing.docs) {
      if (!incomingIds.has(doc.id)) {
        batchOps.push({ type: 'delete', ref: doc.ref });
      }
    }
    batchOps.push({
      type: 'set',
      ref: userRef,
      data: {
        portfolioSyncedAt: now,
        portfolioAssetCount: assets.length,
        updatedAt: now,
      },
      merge: true,
    });

    const CHUNK = 400;
    for (let i = 0; i < batchOps.length; i += CHUNK) {
      const chunk = batchOps.slice(i, i + CHUNK);
      const batch = db.batch();
      for (const op of chunk) {
        if (op.type === 'delete') {
          batch.delete(op.ref);
        } else {
          batch.set(op.ref, op.data, op.merge ? { merge: true } : undefined);
        }
      }
      await batch.commit();
    }

    return NextResponse.json({
      ok: true,
      synced: assets.length,
      removed: existing.docs.filter((d) => !incomingIds.has(d.id)).length,
      portfolioSyncedAt: now,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to sync portfolio';
    console.error('POST /api/portfolio/sync', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
