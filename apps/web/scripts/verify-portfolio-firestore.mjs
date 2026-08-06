import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const env = {};
for (const line of readFileSync(resolve(root, '.env.local'), 'utf8').split(/\r?\n/)) {
  const t = line.trim();
  if (!t || t.startsWith('#')) continue;
  const i = t.indexOf('=');
  if (i <= 0) continue;
  let v = t.slice(i + 1).trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
  env[t.slice(0, i).trim()] = v.replace(/\\n/g, '\n');
}

if (!getApps().length) {
  initializeApp({
    credential: cert({
      projectId: env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      clientEmail: env.FIREBASE_ADMIN_CLIENT_EMAIL,
      privateKey: env.FIREBASE_ADMIN_PRIVATE_KEY,
    }),
    projectId: env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  });
}

const db = getFirestore();
const schema = await db.collection('schema').doc('portfolio_assets').get();
const example = await db.collection('_system').doc('portfolio').collection('assets').doc('_example').get();
const users = await db.collection('users').get();

console.log(
  JSON.stringify(
    {
      schemaExists: schema.exists,
      path: schema.data()?.collectionPath,
      exampleExists: example.exists,
      users: users.docs.map((d) => ({
        email: d.data().email,
        role: d.data().role,
        status: d.data().status,
        portfolioAssetCount: d.data().portfolioAssetCount,
        portfolioSyncedAt: d.data().portfolioSyncedAt,
      })),
    },
    null,
    2
  )
);
