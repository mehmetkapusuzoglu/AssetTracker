# Web Application

## Development

```bash
npm install
npm run dev
```

The application will be available at http://localhost:3000

## Firebase Auth

1. In Firebase Console (`assettracker-ef56b`) enable **Authentication → Email/Password** and create a **Firestore** database.
2. Deploy rules from [`firestore.rules`](./firestore.rules).
3. Copy [`.env.example`](./.env.example) to `.env.local` and fill Web app config + Admin SDK service account fields.
4. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env.local` (never commit). Then create the admin user:

```bash
pnpm --filter @asset-tracker/web bootstrap:admin
```

Firebase Auth stores the password hashed. The app never persists plaintext passwords.

- Guest: use **Sign in** / **Sign up** in the top bar.
- New users get `status: pending` (max 5 assets, 1 price refresh/day).
- Admins use **User management** (`/admin/users`) to approve or reject.

## Build

```bash
npm run build
npm start
```

## Troubleshooting

### Workspace dependencies not found

If you get errors about workspace dependencies, install them separately:

```bash
# From root
pnpm install

# Or install each package
cd ../../packages/shared && npm install
cd ../design-system && npm install
cd ../api-client && npm install
cd ../../apps/web && npm install
```

### Port already in use

Next.js will automatically use the next available port (3001, 3002, etc.)

### TypeScript errors

```bash
npm run type-check
```
