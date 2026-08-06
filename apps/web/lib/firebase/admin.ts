import type { App } from 'firebase-admin/app';
import type { Auth } from 'firebase-admin/auth';
import type { Firestore } from 'firebase-admin/firestore';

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

  try {
    // Lazy require so serverless cold starts fail inside route try/catch as JSON
    // instead of crashing the module graph with an HTML 500.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { getApps, initializeApp, cert } = require('firebase-admin/app') as typeof import('firebase-admin/app');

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
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { getAuth } = require('firebase-admin/auth') as typeof import('firebase-admin/auth');
  return getAuth(getAdminApp());
}

export function getAdminDb(): Firestore {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { getFirestore } =
    require('firebase-admin/firestore') as typeof import('firebase-admin/firestore');
  return getFirestore(getAdminApp());
}

export const USERS_COLLECTION = 'users';
/** Subcollection under users/{uid} — written via Admin SDK sync API only. */
export const USER_ASSETS_COLLECTION = 'assets';
