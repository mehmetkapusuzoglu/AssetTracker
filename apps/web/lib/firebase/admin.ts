import { App, cert, getApps, initializeApp } from 'firebase-admin/app';
import { Auth, getAuth } from 'firebase-admin/auth';
import { Firestore, getFirestore } from 'firebase-admin/firestore';

function getPrivateKey(): string | undefined {
  let raw = process.env.FIREBASE_ADMIN_PRIVATE_KEY;
  if (!raw) return undefined;
  raw = raw.trim();
  // Vercel UI sometimes wraps the whole value in quotes (possibly more than once)
  while (
    (raw.startsWith('"') && raw.endsWith('"')) ||
    (raw.startsWith("'") && raw.endsWith("'"))
  ) {
    raw = raw.slice(1, -1).trim();
  }
  // Env UIs often store literal \n; also normalize Windows line endings
  raw = raw.replace(/\\n/g, '\n').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  // Rare: PEM pasted as one line without newlines
  if (raw.includes('-----BEGIN') && !raw.includes('\n')) {
    raw = raw
      .replace(/-----BEGIN ([^-]+)-----/, '-----BEGIN $1-----\n')
      .replace(/-----END ([^-]+)-----/, '\n-----END $1-----');
  }
  return raw;
}

export function isFirebaseAdminConfigured(): boolean {
  return Boolean(
    process.env.FIREBASE_ADMIN_CLIENT_EMAIL?.trim() && getPrivateKey()
  );
}

let app: App | undefined;

export function getAdminApp(): App {
  if (app) return app;
  if (getApps().length) {
    app = getApps()[0]!;
    return app;
  }

  const projectId =
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    process.env.FIREBASE_PROJECT_ID ||
    'assettracker-ef56b';
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL?.trim();
  const privateKey = getPrivateKey();

  if (!clientEmail || !privateKey) {
    throw new Error(
      'Firebase Admin is not configured. Set FIREBASE_ADMIN_CLIENT_EMAIL and FIREBASE_ADMIN_PRIVATE_KEY.'
    );
  }

  try {
    app = initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey,
      }),
      projectId,
    });
    return app;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Firebase Admin init failed: ${message}`);
  }
}

export function getAdminAuth(): Auth {
  return getAuth(getAdminApp());
}

export function getAdminDb(): Firestore {
  return getFirestore(getAdminApp());
}

export const USERS_COLLECTION = 'users';
/** Subcollection under users/{uid} — written via Admin SDK sync API only. */
export const USER_ASSETS_COLLECTION = 'assets';
/** Daily app-open counters — written via Admin SDK analytics API only. */
export const DAILY_APP_OPENS_COLLECTION = 'daily_app_opens';
