import {NextRequest, NextResponse} from 'next/server';
import {
  getAdminAuth,
  getAdminDb,
  USERS_COLLECTION,
  USER_ASSETS_COLLECTION,
} from '@/lib/firebase/admin';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const BATCH_LIMIT = 400;

/**
 * Permanently deletes the signed-in user's Auth account, Firestore profile,
 * and portfolio assets subcollection.
 */
export async function DELETE(req: NextRequest) {
  try {
    const header = req.headers.get('authorization') || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token) {
      return NextResponse.json({error: 'Unauthorized'}, {status: 401});
    }

    const auth = getAdminAuth();
    const decoded = await auth.verifyIdToken(token);
    const uid = decoded.uid;
    const db = getAdminDb();
    const userRef = db.collection(USERS_COLLECTION).doc(uid);

    // Wipe portfolio assets under users/{uid}/assets
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const assetsSnap = await userRef
        .collection(USER_ASSETS_COLLECTION)
        .limit(BATCH_LIMIT)
        .get();
      if (assetsSnap.empty) break;

      const batch = db.batch();
      assetsSnap.docs.forEach(docSnap => batch.delete(docSnap.ref));
      await batch.commit();
      if (assetsSnap.size < BATCH_LIMIT) break;
    }

    const userSnap = await userRef.get();
    if (userSnap.exists) {
      await userRef.delete();
    }

    try {
      await auth.deleteUser(uid);
    } catch (error: unknown) {
      const code =
        error && typeof error === 'object' && 'code' in error
          ? String((error as {code?: string}).code)
          : '';
      // Already gone is fine (idempotent delete)
      if (code !== 'auth/user-not-found') {
        throw error;
      }
    }

    return NextResponse.json({ok: true});
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Failed to delete account';
    console.error('DELETE /api/auth/account', error);
    const unauthorized =
      typeof message === 'string' &&
      (message.includes('Decoding Firebase ID token failed') ||
        message.includes('Firebase ID token has expired') ||
        message.toLowerCase().includes('unauthorized'));
    return NextResponse.json(
      {error: message},
      {status: unauthorized ? 401 : 500},
    );
  }
}
