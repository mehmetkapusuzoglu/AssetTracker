import AppIntents
import WidgetKit

@available(iOS 17.0, *)
enum RefreshQuotaError: Error, CustomLocalizedStringResourceConvertible {
  case exhausted(locale: String)

  var localizedStringResource: LocalizedStringResource {
    switch self {
    case .exhausted(let locale):
      if locale == "tr" {
        return "Bugünkü yenileme hakkınız bitti. Yarın tekrar deneyin."
      }
      return "Daily valuation limit reached. Available again tomorrow."
    }
  }
}

@available(iOS 17.0, *)
struct RefreshPortfolioIntent: AppIntent {
  static var title: LocalizedStringResource = "Refresh portfolio"
  static var description = IntentDescription("Fetches latest prices and updates the widget.")

  func perform() async throws -> some IntentResult {
    let snapshot = WidgetSnapshotData.load()
    if !WidgetSharedStore.hasValuationRemaining() {
      let message = WidgetSharedStore.quotaExhaustedMessage(locale: snapshot.locale)
      WidgetSharedStore.setQuotaBlockedMessage(message)
      WidgetCenter.shared.reloadAllTimelines()
      throw RefreshQuotaError.exhausted(locale: snapshot.locale)
    }

    // Pass 1: mark pending + reload so the widget can paint the loading overlay.
    // Pass 2 (getTimeline): runs the network fetch and only then calls completion.
    WidgetSharedStore.beginRefresh()
    WidgetCenter.shared.reloadAllTimelines()
    return .result()
  }
}
