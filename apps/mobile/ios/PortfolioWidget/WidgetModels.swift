import Foundation

let widgetAppGroupId = "group.com.muberracelen.assettracker"

struct WidgetAsset: Codable {
  let type: String
  let symbol: String
  let quantity: Double
}

/// Coordinates the two-pass refresh so loading UI can paint before network work.
enum WidgetRefreshPhase: String {
  /// Intent just requested a refresh; next timeline should show loading only.
  case pending
  /// Timeline is (or should be) running the network fetch before completing.
  case running
  case idle
}

struct WidgetSnapshotData {
  let totalValueFormatted: String
  let totalGainFormatted: String
  let totalGainTry: Double
  let dailyChangeFormatted: String
  let dailyChangeTry: Double
  let lastUpdatedFormatted: String
  let locale: String
  let hasData: Bool
  let isRefreshing: Bool
  let refreshStartedAt: TimeInterval
  let refreshPhase: WidgetRefreshPhase
  let remainingValuations: Int
  let valuationLimit: Int
  let valuationDayKey: String
  let quotaBlockedMessage: String

  static let empty = WidgetSnapshotData(
    totalValueFormatted: "",
    totalGainFormatted: "",
    totalGainTry: 0,
    dailyChangeFormatted: "",
    dailyChangeTry: 0,
    lastUpdatedFormatted: "",
    locale: "tr",
    hasData: false,
    isRefreshing: false,
    refreshStartedAt: 0,
    refreshPhase: .idle,
    remainingValuations: 0,
    valuationLimit: 0,
    valuationDayKey: "",
    quotaBlockedMessage: ""
  )

  /// Stuck-loading guard if the extension is killed mid-refresh.
  var refreshTimedOut: Bool {
    guard isRefreshing, refreshStartedAt > 0 else { return false }
    return Date().timeIntervalSince1970 - refreshStartedAt > 60
  }

  static func load() -> WidgetSnapshotData {
    guard let defaults = UserDefaults(suiteName: widgetAppGroupId) else {
      return .empty
    }
    let phaseRaw = defaults.string(forKey: "refreshPhase") ?? WidgetRefreshPhase.idle.rawValue
    return WidgetSnapshotData(
      totalValueFormatted: defaults.string(forKey: "totalValueFormatted") ?? "",
      totalGainFormatted: defaults.string(forKey: "totalGainFormatted") ?? "",
      totalGainTry: defaults.double(forKey: "totalGainTRY"),
      dailyChangeFormatted: defaults.string(forKey: "dailyChangeFormatted") ?? "",
      dailyChangeTry: defaults.double(forKey: "dailyChangeTRY"),
      lastUpdatedFormatted: defaults.string(forKey: "lastUpdatedFormatted") ?? "",
      locale: defaults.string(forKey: "locale") ?? "tr",
      hasData: defaults.bool(forKey: "hasData"),
      isRefreshing: defaults.bool(forKey: "isRefreshing"),
      refreshStartedAt: defaults.double(forKey: "refreshStartedAt"),
      refreshPhase: WidgetRefreshPhase(rawValue: phaseRaw) ?? .idle,
      remainingValuations: defaults.object(forKey: "remainingValuations") as? Int
        ?? defaults.integer(forKey: "remainingValuations"),
      valuationLimit: defaults.object(forKey: "valuationLimit") as? Int
        ?? defaults.integer(forKey: "valuationLimit"),
      valuationDayKey: defaults.string(forKey: "valuationDayKey") ?? "",
      quotaBlockedMessage: defaults.string(forKey: "quotaBlockedMessage") ?? ""
    )
  }
}

enum WidgetSharedStore {
  static func defaults() -> UserDefaults? {
    UserDefaults(suiteName: widgetAppGroupId)
  }

  static func localDayKey(_ date: Date = Date()) -> String {
    let formatter = DateFormatter()
    formatter.calendar = Calendar.current
    formatter.locale = Locale(identifier: "en_US_POSIX")
    formatter.timeZone = TimeZone.current
    formatter.dateFormat = "yyyy-MM-dd"
    return formatter.string(from: date)
  }

  static func readAssets() -> [WidgetAsset] {
    guard
      let json = defaults()?.string(forKey: "assetsJson"),
      let data = json.data(using: .utf8),
      let assets = try? JSONDecoder().decode([WidgetAsset].self, from: data)
    else {
      return []
    }
    return assets
  }

  static func readTotalValueTry() -> Double {
    defaults()?.double(forKey: "totalValueTRY") ?? 0
  }

  static func readTotalGainTry() -> Double {
    defaults()?.double(forKey: "totalGainTRY") ?? 0
  }

  /// Effective remaining valuations for today (-1 = unlimited).
  static func remainingValuationsToday() -> Int {
    guard let defaults = defaults() else { return 0 }
    let limit = defaults.object(forKey: "valuationLimit") != nil
      ? defaults.integer(forKey: "valuationLimit")
      : 0
    if limit < 0 {
      return -1
    }
    let dayKey = defaults.string(forKey: "valuationDayKey") ?? ""
    let today = localDayKey()
    if dayKey != today {
      // New local day before the app syncs — allow up to the plan limit.
      return max(0, limit)
    }
    return max(0, defaults.integer(forKey: "remainingValuations"))
  }

  static func hasValuationRemaining() -> Bool {
    let remaining = remainingValuationsToday()
    return remaining < 0 || remaining > 0
  }

  static func quotaExhaustedMessage(locale: String) -> String {
    if locale == "tr" {
      return "Bugünkü yenileme hakkınız bitti. Yarın tekrar deneyin."
    }
    return "Daily valuation limit reached. Available again tomorrow."
  }

  static func setQuotaBlockedMessage(_ message: String) {
    guard let defaults = defaults() else { return }
    defaults.set(message, forKey: "quotaBlockedMessage")
    defaults.set(Date().timeIntervalSince1970, forKey: "quotaBlockedAt")
    defaults.synchronize()
  }

  static func clearQuotaBlockedMessage() {
    guard let defaults = defaults() else { return }
    defaults.removeObject(forKey: "quotaBlockedMessage")
    defaults.removeObject(forKey: "quotaBlockedAt")
    defaults.synchronize()
  }

  static func quotaBlockedAge() -> TimeInterval {
    guard let defaults = defaults() else { return .infinity }
    let started = defaults.double(forKey: "quotaBlockedAt")
    guard started > 0 else { return .infinity }
    return Date().timeIntervalSince1970 - started
  }

  /// Decrements remaining and queues a consume for the app to sync to Firestore.
  static func consumeOneValuation() {
    guard let defaults = defaults() else { return }
    let limit = defaults.object(forKey: "valuationLimit") != nil
      ? defaults.integer(forKey: "valuationLimit")
      : 0
    if limit < 0 {
      // Unlimited (admin) — still count pending so analytics/reminders stay consistent.
      let pending = defaults.integer(forKey: "pendingQuotaConsumes")
      defaults.set(pending + 1, forKey: "pendingQuotaConsumes")
      defaults.synchronize()
      return
    }

    let today = localDayKey()
    let dayKey = defaults.string(forKey: "valuationDayKey") ?? ""
    var remaining: Int
    if dayKey != today {
      remaining = max(0, limit)
      defaults.set(today, forKey: "valuationDayKey")
    } else {
      remaining = max(0, defaults.integer(forKey: "remainingValuations"))
    }
    remaining = max(0, remaining - 1)
    defaults.set(remaining, forKey: "remainingValuations")
    let pending = defaults.integer(forKey: "pendingQuotaConsumes")
    defaults.set(pending + 1, forKey: "pendingQuotaConsumes")
    defaults.synchronize()
  }

  static func beginRefresh() {
    guard let defaults = defaults() else { return }
    defaults.set(true, forKey: "isRefreshing")
    defaults.set(Date().timeIntervalSince1970, forKey: "refreshStartedAt")
    defaults.set(WidgetRefreshPhase.pending.rawValue, forKey: "refreshPhase")
    defaults.removeObject(forKey: "quotaBlockedMessage")
    defaults.synchronize()
  }

  static func markRefreshRunning() {
    guard let defaults = defaults() else { return }
    defaults.set(WidgetRefreshPhase.running.rawValue, forKey: "refreshPhase")
    defaults.synchronize()
  }

  static func endRefresh() {
    guard let defaults = defaults() else { return }
    defaults.set(false, forKey: "isRefreshing")
    defaults.removeObject(forKey: "refreshStartedAt")
    defaults.set(WidgetRefreshPhase.idle.rawValue, forKey: "refreshPhase")
    defaults.synchronize()
  }

  static func setRefreshing(_ refreshing: Bool) {
    if refreshing {
      beginRefresh()
    } else {
      endRefresh()
    }
  }

  static func saveRefreshResult(
    totalTry: Double,
    totalFormatted: String,
    totalGainTry: Double,
    totalGainFormatted: String,
    changeTry: Double,
    changeFormatted: String,
    lastUpdated: String,
    lastUpdatedFormatted: String
  ) {
    guard let defaults = defaults() else { return }
    defaults.set(totalTry, forKey: "totalValueTRY")
    defaults.set(totalFormatted, forKey: "totalValueFormatted")
    defaults.set(totalGainTry, forKey: "totalGainTRY")
    defaults.set(totalGainFormatted, forKey: "totalGainFormatted")
    defaults.set(changeTry, forKey: "dailyChangeTRY")
    defaults.set(changeFormatted, forKey: "dailyChangeFormatted")
    defaults.set(lastUpdated, forKey: "lastUpdated")
    defaults.set(lastUpdatedFormatted, forKey: "lastUpdatedFormatted")
    defaults.set(true, forKey: "hasData")
    // Clear loading in the same write so a killed extension cannot leave prices
    // updated while isRefreshing stays true.
    defaults.set(false, forKey: "isRefreshing")
    defaults.removeObject(forKey: "refreshStartedAt")
    defaults.set(WidgetRefreshPhase.idle.rawValue, forKey: "refreshPhase")
    defaults.synchronize()
  }
}
