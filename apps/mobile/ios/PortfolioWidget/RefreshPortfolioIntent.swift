import AppIntents
import WidgetKit

@available(iOS 17.0, *)
struct RefreshPortfolioIntent: AppIntent {
  static var title: LocalizedStringResource = "Refresh portfolio"
  static var description = IntentDescription("Fetches latest prices and updates the widget.")

  func perform() async throws -> some IntentResult {
    await WidgetPriceService.refresh()
    return .result()
  }
}
