/**
 * One-time admin bootstrap.
 * Requires env: ADMIN_EMAIL, ADMIN_PASSWORD, FIREBASE_ADMIN_CLIENT_EMAIL, FIREBASE_ADMIN_PRIVATE_KEY
 *
 * Usage from repo root:
 *   pnpm --filter @asset-tracker/web bootstrap:admin
 */

import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const text = fs.readFileSync(filePath, 'utf8');
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

loadEnvFile(path.join(__dirname, '..', '.env.local'));
loadEnvFile(path.join(__dirname, '..', '.env'));

async function main() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const projectId =
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    process.env.FIREBASE_PROJECT_ID ||
    'assettracker-ef56b';
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const privateKey = (process.env.FIREBASE_ADMIN_PRIVATE_KEY || '').replace(/\\n/g, '\n');

  if (!email || !password) {
    console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD in apps/web/.env.local');
    process.exit(1);
  }
  if (!clientEmail || !privateKey) {
    console.error('Set FIREBASE_ADMIN_CLIENT_EMAIL and FIREBASE_ADMIN_PRIVATE_KEY in apps/web/.env.local');
    process.exit(1);
  }

  if (!getApps().length) {
    initializeApp({
      credential: cert({ projectId, clientEmail, privateKey }),
      projectId,
    });
  }

  const auth = getAuth();
  const db = getFirestore();

  let user;
  try {
    user = await auth.getUserByEmail(email);
    await auth.updateUser(user.uid, { password, displayName: user.displayName || 'Admin' });
    console.log('Updated existing auth user password for', email);
  } catch (err) {
    if (err.code === 'auth/user-not-found') {
      user = await auth.createUser({
        email,
        password,
        displayName: 'Admin',
        emailVerified: true,
      });
      console.log('Created auth user', email);
    } else {
      throw err;
    }
  }

  await auth.setCustomUserClaims(user.uid, { admin: true });

  await db.collection('users').doc(user.uid).set(
    {
      email,
      displayName: user.displayName || 'Admin',
      role: 'admin',
      status: 'approved',
      lastPriceRefreshAt: null,
      updatedAt: FieldValue.serverTimestamp(),
      createdAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  console.log('Admin profile ready:', { uid: user.uid, email, role: 'admin', status: 'approved' });
  console.log('Password is stored only in Firebase Auth (hashed). Never commit .env.local.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
