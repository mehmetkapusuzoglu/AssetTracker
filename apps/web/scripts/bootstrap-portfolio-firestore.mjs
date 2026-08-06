/**
 * One-shot: bootstrap Firestore portfolio assets schema for AssetTracker.
 * Creates schema doc + prepares approved user docs for users/{uid}/assets.
 *
 * Usage (from apps/web): node scripts/bootstrap-portfolio-firestore.mjs
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const __dirname = dirname(fileURLToPath(import.meta.url));
const webRoot = resolve(__dirname, '..');

function loadEnvLocal() {
  const path = resolve(webRoot, '.env.local');
  if (!existsSync(path)) throw new Error('.env.local not found');
  const text = readFileSync(path, 'utf8');
  const env = {};
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    env[key] = val.replace(/\\n/g, '\n');
  }
  return env;
}

const env = loadEnvLocal();
const projectId = env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || env.FIREBASE_PROJECT_ID || 'assettracker-ef56b';
const clientEmail = env.FIREBASE_ADMIN_CLIENT_EMAIL;
const privateKey = env.FIREBASE_ADMIN_PRIVATE_KEY;

if (!clientEmail || !privateKey) {
  throw new Error('Missing FIREBASE_ADMIN_CLIENT_EMAIL or FIREBASE_ADMIN_PRIVATE_KEY');
}

if (!getApps().length) {
  initializeApp({
    credential: cert({ projectId, clientEmail, privateKey }),
    projectId,
  });
}

const db = getFirestore();

const SCHEMA = {
  collectionPath: 'users/{uid}/assets/{assetId}',
  writtenBy: 'Admin SDK via POST /api/portfolio/sync',
  localSourceOfTruth: 'localStorage portfolio_assets',
  fields: {
    id: 'string',
    type: 'string (stock|gold|currency|fund|crypto|silver|...)',
    symbol: 'string',
    name: 'string',
    quantity: 'number',
    purchasePrice: 'number',
    purchaseCurrency: 'string',
    purchaseDate: 'string YYYY-MM-DD',
    currentPrice: 'number optional',
    currentCurrency: 'string optional',
    currentValue: 'number optional',
    currentValueInTRY: 'number optional',
    gain: 'number optional',
    gainPercent: 'number optional',
    gainInTRY: 'number optional',
    syncedAt: 'ISO string set on sync',
  },
  userDocMeta: {
    portfolioSyncedAt: 'ISO string | null',
    portfolioAssetCount: 'number',
  },
  access: 'approved users and admins only (server-enforced)',
  bootstrappedAt: new Date().toISOString(),
};

async function main() {
  console.log(`Project: ${projectId}`);

  // 1) Schema / catalog document (creates top-level "schema" collection)
  const schemaRef = db.collection('schema').doc('portfolio_assets');
  await schemaRef.set(SCHEMA, { merge: true });
  console.log('OK schema/portfolio_assets');

  // 2) Visible sample path under _system so Console shows assets shape once
  //    (does not attach to a real user). Safe to delete later.
  const sampleRef = db
    .collection('_system')
    .doc('portfolio')
    .collection('assets')
    .doc('_example');
  await sampleRef.set(
    {
      id: '_example',
      type: 'currency',
      symbol: 'USD',
      name: 'Example asset (safe to delete)',
      quantity: 0,
      purchasePrice: 0,
      purchaseCurrency: 'TRY',
      purchaseDate: '1970-01-01',
      syncedAt: new Date().toISOString(),
      _placeholder: true,
    },
    { merge: true }
  );
  console.log('OK _system/portfolio/assets/_example');

  // 3) Prepare real user docs (approved/admin) with portfolio meta fields
  const usersSnap = await db.collection('users').get();
  let prepared = 0;
  let skipped = 0;
  for (const doc of usersSnap.docs) {
    const data = doc.data() || {};
    const isAdmin = data.role === 'admin';
    const isApproved = isAdmin || data.status === 'approved';
    if (!isApproved) {
      skipped += 1;
      continue;
    }
    const patch = {
      updatedAt: new Date().toISOString(),
    };
    if (data.portfolioAssetCount === undefined) {
      patch.portfolioAssetCount = 0;
    }
    if (data.portfolioSyncedAt === undefined) {
      patch.portfolioSyncedAt = null;
    }
    await doc.ref.set(patch, { merge: true });
    prepared += 1;
  }
  console.log(`Users prepared: ${prepared}, skipped (pending/rejected): ${skipped}, total: ${usersSnap.size}`);
  console.log('Done. Collection path for sync: users/{uid}/assets/{assetId}');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
