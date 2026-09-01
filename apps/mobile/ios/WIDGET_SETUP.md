# Home Screen Widget Setup (iOS)

The widget extension target **PortfolioWidget** is wired in `AssetTrackerMobile.xcodeproj`.
Source lives in `ios/PortfolioWidget/`; the React Native bridge is in
`ios/AssetTrackerMobile/WidgetBridgeModule.*` and `WidgetReloader.swift`.

Android is fully wired in Gradle — no manual IDE steps.

## How to add the widget (important)

**Widgets are NOT added by long-pressing the app icon.**

| Platform | How to add |
|----------|------------|
| **iOS** | Long-press **Home Screen** (empty area) → **Edit Home Screen** → **+** (top left) → search **Asset Tracker** → Add Widget |
| **Android** | Long-press **Home Screen** → **Widgets** → find **Asset Tracker** |

On iOS, long-pressing the app icon only shows app shortcuts — WidgetKit widgets always come from the Home Screen widget gallery.

## 1. App Group (main app + widget extension)

1. Open `ios/AssetTrackerMobile.xcworkspace` in Xcode.
2. Select the **AssetTrackerMobile** target → **Signing & Capabilities**.
3. **+ Capability** → **App Groups** → add `group.com.muberracelen.assettracker`.
4. Ensure **Code Signing Entitlements** points to
   `AssetTrackerMobile/AssetTrackerMobile.entitlements` (Debug + Release).

Repeat the same App Group for the **PortfolioWidget** extension target.

Shared keys written by the app:

| Key | Type |
|-----|------|
| `totalValueTRY` | double |
| `totalValueFormatted` | string |
| `dailyChangeTRY` | double |
| `dailyChangeFormatted` | string |
| `lastUpdated` | ISO string |
| `lastUpdatedFormatted` | string |
| `locale` | `tr` / `en` |
| `hasData` | bool |
| `assetsJson` | JSON array `[{type, symbol, quantity}]` for background refresh |
| `isRefreshing` | bool (set by widget during background valuation) |

## 2. Native bridge files (main target)

These are already referenced in the Xcode project:

- `AssetTrackerMobile/WidgetBridgeModule.h`
- `AssetTrackerMobile/WidgetBridgeModule.mm`
- `AssetTrackerMobile/WidgetReloader.swift`

If Xcode prompts for a bridging header when building, accept it.

## 3. Widget extension target

The **PortfolioWidget** app-extension target is already in `project.pbxproj` and
embedded in the main app. Verify in Xcode:

- **PortfolioWidget** target exists with:
  - `PortfolioWidget.swift`
  - `RefreshPortfolioIntent.swift` (iOS 17+ interactive button)
  - `WidgetPriceService.swift` (background API fetch)
  - `WidgetModels.swift` (shared types + App Group read/write)
- **Signing & Capabilities → App Groups**: `group.com.muberracelen.assettracker`
- **Code Signing Entitlements**: `PortfolioWidget/PortfolioWidget.entitlements`
- Bundle ID: `com.muberracelen.assettracker.PortfolioWidget`
- **Frameworks**: WidgetKit, SwiftUI, AppIntents

If the target is missing after a merge conflict, recreate it via
**File → New → Target… → Widget Extension** and point it at the existing files
under `ios/PortfolioWidget/`.

## 4. Background valuation (no app launch)

| Platform | Mechanism |
|----------|-----------|
| **Android** | Broadcast `ACTION_REFRESH` → `WidgetPriceRefresher` fetches `/api/v1/prices/bulk` + exchange rates, updates SharedPreferences, redraws widget |
| **iOS 17+** | `RefreshPortfolioIntent` (AppIntent) → `WidgetPriceService.refresh()` via URLSession, writes App Group, reloads timelines |
| **iOS 15–16** | Refresh button falls back to `assettracker://refresh-prices` deep link (opens app) |

The valuation button is **icon-only** (↻). Accessibility label remains “Değerleme” / “Valuation”.

API base: `https://www.assettracker.com.tr` with fallback to Vercel (same as mobile app).

## 5. Build & test

```bash
cd apps/mobile
npx react-native run-ios
# or
npx react-native run-android
```

### Test steps

1. Open the app, add at least one asset, pull to refresh (or tap Değerleme in-app).
2. Add the **Asset Tracker** widget from the Home Screen widget gallery.
3. Confirm the widget shows formatted TRY total, daily change, and last updated.
4. Confirm the bottom control is a **yellow ↻ icon only** (no “Değerleme” text).
5. **Background refresh test** (app killed or in background):
   - **Android**: Tap ↻ — widget should show a spinner, then update total without opening the app.
   - **iOS 17+**: Tap ↻ — same behavior via AppIntent (no app launch).
   - **iOS 15–16**: Tap ↻ opens the app via deep link (limitation).
6. Verify “Güncellendi …” / “Updated …” timestamp changes after widget refresh.

## Troubleshooting

- **Widget not in gallery**: Rebuild the app from Xcode (PortfolioWidget must build and embed). Delete the app from the device/simulator and reinstall.
- **Widget shows empty**: App Group mismatch between app and extension, or bridge files not in the main target.
- **`no_app_group` in Metro logs**: Entitlements not applied; rebuild after step 1.
- **Refresh does nothing (Android)**: Open app once so `assetsJson` is synced. Check device has network access.
- **Refresh opens app (iOS)**: Expected on iOS 15–16; requires iOS 17+ for in-widget AppIntent refresh.
- **Deep link does nothing**: Confirm URL scheme in Info.plist and rebuild.

## Android

No manual IDE steps. After `npx react-native run-android`, add the widget from the
**Home Screen** widget picker (not the app icon menu). Data syncs via
`SharedPreferences` (`asset_tracker_widget`).

Refresh uses `com.assettrackermobile.widget.ACTION_REFRESH` broadcast — no Activity launch.
