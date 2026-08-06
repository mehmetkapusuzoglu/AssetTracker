import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(__dirname, '..', '.env.local');
const text = fs.readFileSync(envPath, 'utf8');

function get(key) {
  const line = text.split(/\r?\n/).find((l) => l.startsWith(`${key}=`));
  if (!line) return '';
  let v = line.slice(key.length + 1).trim();
  if (
    (v.startsWith('"') && v.endsWith('"')) ||
    (v.startsWith("'") && v.endsWith("'"))
  ) {
    v = v.slice(1, -1);
  }
  return v.replace(/\\n/g, '\n');
}

const sa = {
  type: 'service_account',
  project_id: 'assettracker-ef56b',
  private_key: get('FIREBASE_ADMIN_PRIVATE_KEY'),
  client_email: get('FIREBASE_ADMIN_CLIENT_EMAIL'),
  token_uri: 'https://oauth2.googleapis.com/token',
};

const out = path.join(__dirname, '..', '.sa-temp.json');
fs.writeFileSync(out, JSON.stringify(sa, null, 2));
console.log('Wrote', out, 'keyLen', sa.private_key.length, 'email', sa.client_email);
