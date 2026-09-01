import Foundation
import WidgetKit

@objc(WidgetReloader)
final class WidgetReloader: NSObject {
  @objc static func reloadAllTimelines() {
    if #available(iOS 14.0, *) {
      WidgetCenter.shared.reloadAllTimelines()
    }
  }
}
