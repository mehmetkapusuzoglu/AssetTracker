# Store screenshot checklist

Capture screenshots from **release builds** on real devices or simulators/emulators with representative portfolio data (no personal or test credentials visible).

## iPhone (App Store — required)

| Device class | Resolution (portrait) | App Store slot |
|--------------|----------------------|----------------|
| 6.7" (iPhone 15 Pro Max, 14 Pro Max) | 1290 × 2796 | Required |
| 6.5" (iPhone 11 Pro Max, XS Max) | 1242 × 2688 | Required if no 6.7" set |
| 5.5" (iPhone 8 Plus) | 1242 × 2208 | Legacy; optional |

**Suggested screens (3–10 per size):**
1. Portfolio — holdings list with totals
2. Analytics / Dashboard — allocation chart
3. Asset detail or add-asset flow
4. Transactions / activity history
5. Settings — theme & language (shows polish)

## iPad (App Store — required if `UIDeviceFamily` includes iPad)

| Device class | Resolution (portrait) | Notes |
|--------------|----------------------|-------|
| 12.9" iPad Pro (3rd gen+) | 2048 × 2732 | Required for iPad |
| 11" iPad Pro | 1668 × 2388 | Alternative |

Capture at least **3** iPad screenshots showing tablet layout (tabs, wider charts).

## Android phone (Play Console — required)

| Type | Min size | Max size |
|------|----------|----------|
| Phone | 320 × 320 | 3840 × 3840 |
| Recommended | 1080 × 1920 or 1440 × 2560 | 16:9 or 9:16 |

**Minimum 2 phone screenshots** (Google recommends 8 for feature graphic campaigns).

Same narrative as iPhone: Portfolio → Analytics → Settings.

## Android tablet (Play Console — optional but recommended)

| Type | Notes |
|------|-------|
| 7" tablet | 1024 × 600 minimum |
| 10" tablet | 1920 × 1200 recommended |

Include if tablet layout differs meaningfully from phone.

## Feature graphic (Play only)

- **1024 × 500** PNG or JPEG
- Brand + tagline; no excessive text (store policy)

## App Store promotional text (optional)

- 170 characters; can be updated without new binary

## Localization

Provide screenshots for **English** and **Turkish** store listings if both locales are published. UI language in screenshots should match the store locale.

## File organization

```
apps/mobile/store/screenshots/
  ios/
    iphone-6.7/
    ipad-12.9/
  android/
    phone/
    tablet-10/
```

Add `screenshots/` to `.gitignore` if binaries are large; keep this checklist in git.

## Tools

- iOS Simulator: `Cmd+S` or `xcrun simctl io booted screenshot`
- Android Emulator: extended controls → screenshot
- Fastlane Snapshot (optional, future): `fastlane snapshot`
