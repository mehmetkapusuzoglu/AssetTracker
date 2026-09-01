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
fastlane/        # TestFlight & Play internal upload lanes
store/           # App Store / Play listing copy & release checklists
```

## Release (App Store / Play Store)

Store copy, screenshot requirements, and the full submission checklist live in [`store/release-checklist.md`](./store/release-checklist.md).

| Resource | Purpose |
|----------|---------|
| [`store/release-checklist.md`](./store/release-checklist.md) | Pre-flight checklist (version bump, TestFlight, Play internal) |
| [`store/listing-en.md`](./store/listing-en.md) / [`store/listing-tr.md`](./store/listing-tr.md) | Store titles, descriptions, keywords |
| [`store/screenshot-checklist.md`](./store/screenshot-checklist.md) | Required iPhone, iPad, Android screenshot sizes |
| [`fastlane/MANUAL_SETUP.md`](./fastlane/MANUAL_SETUP.md) | Match, signing keys, Play service account (no secrets in repo) |

### Fastlane

From `apps/mobile` after `bundle install` and completing [manual setup](./fastlane/MANUAL_SETUP.md):

```bash
bundle exec fastlane ios build       # local unsigned IPA
bundle exec fastlane ios beta        # TestFlight (requires Match + ASC credentials)
bundle exec fastlane android build   # release AAB (debug keystore until configured)
bundle exec fastlane android internal # Play internal track (requires Play API key)
```

### CI

Push a version tag (`v1.0.0`) or run the **Mobile Release** workflow (`.github/workflows/mobile-release.yml`) to lint, type-check, and produce an Android AAB artifact. iOS CI runs an unsigned simulator build; TestFlight upload stays manual or secret-backed via Fastlane.

### Deep links

Custom URL scheme: `assettracker://` (iOS `Info.plist`, Android `AndroidManifest.xml`). Use for future home-screen widgets and universal links; wire handlers in React Native `Linking` when routes are defined.
