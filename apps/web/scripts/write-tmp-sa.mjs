import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const envPath = resolve(root, '.env.local');
if (!existsSync(envPath)) throw new Error('.env.local missing');

const env = {};
for (const line of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
  const t = line.trim();
  if (!t || t.startsWith('#')) continue;
  const i = t.indexOf('=');
  if (i <= 0) continue;
  let v = t.slice(i + 1).trim();
  if (
    (v.startsWith('"') && v.endsWith('"')) ||
    (v.startsWith("'") && v.endsWith("'"))
  ) {
    v = v.slice(1, -1);
  }
  env[t.slice(0, i).trim()] = v.replace(/\\n/g, '\n');
}

const out = resolve(root, '.tmp-sa.json');
writeFileSync(
  out,
  JSON.stringify({
    type: 'service_account',
    project_id: env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'assettracker-ef56b',
    private_key_id: 'local',
    private_key: env.FIREBASE_ADMIN_PRIVATE_KEY,
    client_email: env.FIREBASE_ADMIN_CLIENT_EMAIL,
    client_id: '0',
    auth_uri: 'https://accounts.google.com/o/oauth2/auth',
    token_uri: 'https://oauth2.googleapis.com/token',
  })
);
console.log(out);
