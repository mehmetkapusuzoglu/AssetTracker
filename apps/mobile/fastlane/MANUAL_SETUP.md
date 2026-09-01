# Fastlane manual setup (credentials & signing)

Do **not** commit signing keys, Match repos, or Play Console service account JSON. Configure these locally or in CI secrets.

## Prerequisites

```bash
cd apps/mobile
bundle install   # installs fastlane via Gemfile
```

## iOS — Apple Developer & TestFlight

1. **Bundle ID:** `com.muberracelen.assettracker` (see `ios/AssetTrackerMobile.xcodeproj`).
2. **App Store Connect:** Create the app record; note Team ID and App Store Connect Team ID.
3. **Update `fastlane/Appfile`:** Replace `YOUR_APPLE_ID@example.com`, `YOUR_APP_STORE_CONNECT_TEAM_ID`, and `YOUR_APPLE_DEVELOPER_TEAM_ID`.
4. **Match (recommended for CI):**
   ```bash
   fastlane match init
   fastlane match appstore
   ```
   Store the Match git repo URL and `MATCH_PASSWORD` in a private repo / CI secrets. Never commit certificates or profiles.
5. **App Store Connect API key (CI alternative to Apple ID):**
   - Create key in App Store Connect → Users and Access → Keys.
   - Set env vars: `APP_STORE_CONNECT_API_KEY_KEY_ID`, `APP_STORE_CONNECT_API_KEY_ISSUER_ID`, `APP_STORE_CONNECT_API_KEY_KEY_FILEPATH` (or base64 content).
6. **Uncomment `match` in `Fastfile` `beta` lane** once Match is ready.
7. **Run beta upload:**
   ```bash
   cd apps/mobile && bundle exec fastlane ios beta
   ```

## Android — Play Console internal track

1. **Application ID:** `com.assettrackermobile` (`android/app/build.gradle`).
2. **Release keystore:** Generate a upload keystore (not debug). Configure `android/app/build.gradle` `signingConfigs.release` via env or `gradle.properties` (local only — do not commit passwords).
3. **Play Console service account:**
   - APIs & Services → create service account with Play Console access (Release manager or Admin).
   - Download JSON key → save as `apps/mobile/fastlane/play-store-api-key.json` (gitignored).
   - Uncomment `json_key_file` in `Appfile` or set `SUPPLY_JSON_KEY` env var.
4. **Run internal upload:**
   ```bash
   cd apps/mobile && bundle exec fastlane android internal
   ```

## CI secrets checklist

| Secret | Platform | Purpose |
|--------|----------|---------|
| `MATCH_PASSWORD` | iOS | Decrypt Match certificates |
| `MATCH_GIT_BASIC_AUTHORIZATION` | iOS | Clone private Match repo |
| `APP_STORE_CONNECT_API_KEY_*` | iOS | TestFlight upload without 2FA |
| `ANDROID_KEYSTORE_BASE64` | Android | Release signing in CI |
| `ANDROID_KEYSTORE_PASSWORD` | Android | Keystore password |
| `ANDROID_KEY_ALIAS` | Android | Key alias |
| `ANDROID_KEY_PASSWORD` | Android | Key password |
| `PLAY_STORE_JSON_KEY` | Android | Play upload API |

## Local build-only (no secrets)

```bash
cd apps/mobile
bundle exec fastlane ios build      # unsigned IPA path under build/ios
bundle exec fastlane android build  # AAB under android/app/build/outputs/bundle/release/
```

Release AABs in CI currently use the **debug keystore** until production signing is configured (`android/app/build.gradle`).
