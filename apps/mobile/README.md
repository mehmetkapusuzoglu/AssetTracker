# Asset Tracker Mobile — Pure React Native CLI

Expo is **not** used. This app lives in the pnpm monorepo as `@asset-tracker/mobile`.

## Prerequisites

- Node >= 18, pnpm >= 8
- Android Studio + SDK (Windows: Android first)
- JDK 17

## Setup

From monorepo root:

```bash
pnpm install
```

Configure Firebase (client keys) in `src/config.ts`:

- `FIREBASE_CONFIG.apiKey`
- `FIREBASE_CONFIG.appId`
- optional overrides for authDomain / projectId

`API_BASE_URL` defaults to `https://www.assettracker.com.tr` (fallback: `https://asset-tracker-sooty.vercel.app`).

## Run (Android)

```bash
pnpm --filter @asset-tracker/mobile start
pnpm --filter @asset-tracker/mobile android
```

## Structure

```
src/
  screens/
  components/
  navigation/
  services/      # HTTP + Firebase (renamed from api/)
  types/         # Web/shared TypeScript definitions
  store/
  theme/
  utils/
  i18n/
```
