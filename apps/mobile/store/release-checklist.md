# Mobile release checklist

Use this before every App Store / Play Store submission. Links: [English listing](./listing-en.md) · [Turkish listing](./listing-tr.md) · [Fastlane setup](../fastlane/MANUAL_SETUP.md)

## 1. Version bump

- [ ] `apps/mobile/package.json` → `"version"`
- [ ] iOS: `MARKETING_VERSION` and `CURRENT_PROJECT_VERSION` in `ios/AssetTrackerMobile.xcodeproj/project.pbxproj` (or use `fastlane increment_build_number`)
- [ ] Android: `versionName` and increment `versionCode` in `android/app/build.gradle`
- [ ] Tag release in git: `v1.0.1` (triggers `.github/workflows/mobile-release.yml`)

## 2. Changelog

- [ ] Update `store/CHANGELOG.md` (create per release) or GitHub Release notes
- [ ] User-facing bullets in EN and TR for store “What’s New” (4000 chars max App Store)

## 3. Quality gates

- [ ] `pnpm --filter @asset-tracker/mobile lint`
- [ ] `pnpm --filter @asset-tracker/mobile type-check`
- [ ] `pnpm --filter @asset-tracker/mobile test`
- [ ] Smoke test on physical iPhone and Android device
- [ ] Verify Firebase auth, price refresh, and portfolio sync

## 4. Store metadata

- [ ] Title, subtitle, descriptions from [listing-en.md](./listing-en.md) / [listing-tr.md](./listing-tr.md)
- [ ] Privacy policy URL: [privacy-policy-url](./privacy-policy-url) → `https://www.assettracker.com.tr/privacy_policy`
- [ ] Support URL: [support-url](./support-url)
- [ ] Terms / KVKK: `https://www.assettracker.com.tr/terms`, `/kvkk` (in-app Settings)
- [ ] Screenshots per [screenshot-checklist.md](./screenshot-checklist.md)
- [ ] App icon 1024×1024 (no alpha for App Store)
- [ ] Play feature graphic 1024×500

## 5. Privacy & compliance

- [ ] App Store privacy questionnaire matches Firebase auth + portfolio data
- [ ] `PrivacyInfo.xcprivacy` present and accurate
- [ ] No unused permission strings in `Info.plist` (location removed if unused)
- [ ] Google Play Data safety form completed
- [ ] Export compliance / encryption (standard HTTPS → typically “No” for custom encryption)

## 6. iOS — TestFlight

- [ ] Certificates & profiles via Match ([MANUAL_SETUP.md](../fastlane/MANUAL_SETUP.md))
- [ ] `bundle exec fastlane ios beta` from `apps/mobile`
- [ ] Internal TestFlight group smoke test (24h if external testers)
- [ ] App Store Connect: build selected, export compliance, content rights
- [ ] Submit for App Review when ready

## 7. Android — Internal testing

- [ ] Release keystore configured (replace debug signing for production)
- [ ] `bundle exec fastlane android internal` or upload AAB from CI artifact
- [ ] Play Console → Internal testing → add testers
- [ ] Pre-launch report reviewed
- [ ] Promote to Closed/Open/Production when stable

## 8. Post-release

- [ ] Monitor crash reports (App Store Connect, Play Console)
- [ ] Verify API endpoints (`www.assettracker.com.tr`) under production load
- [ ] Announce release on web / contact list if applicable

## Quick commands

```bash
# From monorepo root
pnpm --filter @asset-tracker/mobile lint
pnpm --filter @asset-tracker/mobile type-check

# Fastlane (from apps/mobile, after MANUAL_SETUP)
bundle exec fastlane ios beta
bundle exec fastlane android internal

# Local AAB without upload
cd apps/mobile/android && ./gradlew bundleRelease
```

## CI

Push tag `v*` or run **Mobile Release** workflow manually → lint, type-check, Android AAB artifact, optional iOS simulator build.
