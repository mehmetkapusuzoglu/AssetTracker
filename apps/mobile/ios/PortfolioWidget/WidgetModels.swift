import Foundation

let widgetAppGroupId = "group.com.muberracelen.assettracker"

struct WidgetAsset: Codable {
  let type: String
  let symbol: String
  let quantity: Double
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

  static let empty = WidgetSnapshotData(
    totalValueFormatted: "",
    totalGainFormatted: "",
    totalGainTry: 0,
    dailyChangeFormatted: "",
    dailyChangeTry: 0,
    lastUpdatedFormatted: "",
    locale: "tr",
    hasData: false,
    isRefreshing: false
  )

  static func load() -> WidgetSnapshotData {
    guard let defaults = UserDefaults(suiteName: widgetAppGroupId) else {
      return .empty
    }
    return WidgetSnapshotData(
      totalValueFormatted: defaults.string(forKey: "totalValueFormatted") ?? "",
      totalGainFormatted: defaults.string(forKey: "totalGainFormatted") ?? "",
      totalGainTry: defaults.double(forKey: "totalGainTRY"),
      dailyChangeFormatted: defaults.string(forKey: "dailyChangeFormatted") ?? "",
      dailyChangeTry: defaults.double(forKey: "dailyChangeTRY"),
      lastUpdatedFormatted: defaults.string(forKey: "lastUpdatedFormatted") ?? "",
      locale: defaults.string(forKey: "locale") ?? "tr",
      hasData: defaults.bool(forKey: "hasData"),
      isRefreshing: defaults.bool(forKey: "isRefreshing")
    )
  }
}

enum WidgetSharedStore {
  static func defaults() -> UserDefaults? {
    UserDefaults(suiteName: widgetAppGroupId)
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

  static func setRefreshing(_ refreshing: Bool) {
    defaults()?.set(refreshing, forKey: "isRefreshing")
    defaults()?.synchronize()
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
    defaults.synchronize()
  }
}
