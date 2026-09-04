import WidgetKit
import SwiftUI
import AppIntents

private enum WidgetColors {
  static let background = Color(red: 6 / 255, green: 16 / 255, blue: 24 / 255)
  static let textPrimary = Color(red: 248 / 255, green: 250 / 255, blue: 252 / 255)
  static let textSecondary = Color(red: 148 / 255, green: 163 / 255, blue: 184 / 255)
  static let textTertiary = Color(red: 100 / 255, green: 116 / 255, blue: 139 / 255)
  static let accent = Color(red: 255 / 255, green: 195 / 255, blue: 0 / 255)
  static let gain = Color(red: 34 / 255, green: 197 / 255, blue: 94 / 255)
  static let loss = Color(red: 239 / 255, green: 68 / 255, blue: 68 / 255)
}

private struct WidgetCopy {
  let title: String
  let valuation: String
  let overall: String
  let daily: String
  let updated: String
  let loading: String
  let refresh: String
  let empty: String
  let quotaExhausted: String

  static func forLocale(_ locale: String) -> WidgetCopy {
    if locale == "tr" {
      return WidgetCopy(
        title: "Varlık Takip",
        valuation: "Değerleme",
        overall: "Genel",
        daily: "Bugün",
        updated: "Güncellendi %@",
        loading: "Güncelleniyor…",
        refresh: "Yenile",
        empty: "Portföyünüzü senkronize etmek için uygulamayı açın",
        quotaExhausted: "Bugünkü yenileme hakkınız bitti"
      )
    }
    return WidgetCopy(
      title: "Asset Tracker",
      valuation: "Valuation",
      overall: "Overall",
      daily: "Today",
      updated: "Updated %@",
      loading: "Updating…",
      refresh: "Refresh",
      empty: "Open the app to sync your portfolio",
      quotaExhausted: "Daily valuation limit reached"
    )
  }
}

struct PortfolioWidgetEntry: TimelineEntry {
  let date: Date
  let snapshot: WidgetSnapshotData
}

struct PortfolioWidgetProvider: TimelineProvider {
  /// Prevents overlapping network fetches when WidgetKit re-enters getTimeline.
  private static var isFetchInFlight = false

  func placeholder(in context: Context) -> PortfolioWidgetEntry {
    PortfolioWidgetEntry(date: Date(), snapshot: WidgetSnapshotData.empty)
  }

  func getSnapshot(in context: Context, completion: @escaping (PortfolioWidgetEntry) -> Void) {
    completion(PortfolioWidgetEntry(date: Date(), snapshot: WidgetSnapshotData.load()))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<PortfolioWidgetEntry>) -> Void) {
    var snapshot = WidgetSnapshotData.load()

    // Auto-clear quota banner after a short display window.
    if !snapshot.quotaBlockedMessage.isEmpty, !snapshot.isRefreshing {
      let age = WidgetSharedStore.quotaBlockedAge()
      if age >= 8 {
        WidgetSharedStore.clearQuotaBlockedMessage()
        snapshot = WidgetSnapshotData.load()
      } else {
        let entry = PortfolioWidgetEntry(date: Date(), snapshot: snapshot)
        let clearAt = Date().addingTimeInterval(max(0.5, 8 - age))
        completion(Timeline(entries: [entry], policy: .after(clearAt)))
        return
      }
    }

    if snapshot.isRefreshing {
      if snapshot.refreshTimedOut {
        WidgetSharedStore.endRefresh()
        Self.isFetchInFlight = false
        snapshot = WidgetSnapshotData.load()
      } else if snapshot.refreshPhase == .pending {
        // Pass 1 — paint loading immediately, then ask for a quick follow-up timeline
        // that will keep the extension alive while the network request runs.
        WidgetSharedStore.markRefreshRunning()
        let entry = PortfolioWidgetEntry(date: Date(), snapshot: snapshot)
        completion(Timeline(entries: [entry], policy: .after(Date().addingTimeInterval(0.4))))
        return
      } else if Self.isFetchInFlight {
        // Another getTimeline is already awaiting the network; keep loading visible.
        let entry = PortfolioWidgetEntry(date: Date(), snapshot: snapshot)
        completion(Timeline(entries: [entry], policy: .after(Date().addingTimeInterval(1.5))))
        return
      } else {
        // Pass 2 — do not call completion until refresh finishes so the process
        // is not suspended mid-request (which left loading stuck previously).
        Self.isFetchInFlight = true
        Task {
          await WidgetPriceService.refresh()
          Self.isFetchInFlight = false
          let done = WidgetSnapshotData.load()
          // If something left the flag set, force-clear so the UI cannot stick.
          if done.isRefreshing {
            WidgetSharedStore.endRefresh()
          }
          let finalSnapshot = WidgetSnapshotData.load()
          let entry = PortfolioWidgetEntry(date: Date(), snapshot: finalSnapshot)
          let next =
            Calendar.current.date(byAdding: .minute, value: 30, to: Date())
            ?? Date().addingTimeInterval(1800)
          completion(Timeline(entries: [entry], policy: .after(next)))
        }
        return
      }
    }

    let entry = PortfolioWidgetEntry(date: Date(), snapshot: snapshot)
    let next =
      Calendar.current.date(byAdding: .minute, value: 30, to: Date())
      ?? Date().addingTimeInterval(1800)
    completion(Timeline(entries: [entry], policy: .after(next)))
  }
}

struct PortfolioWidgetEntryView: View {
  var entry: PortfolioWidgetEntry
  @Environment(\.widgetFamily) private var family

  private var copy: WidgetCopy {
    WidgetCopy.forLocale(entry.snapshot.locale)
  }

  private var dailyColor: Color {
    if entry.snapshot.dailyChangeTry > 0 { return WidgetColors.gain }
    if entry.snapshot.dailyChangeTry < 0 { return WidgetColors.loss }
    return WidgetColors.textSecondary
  }

  private var overallColor: Color {
    if entry.snapshot.totalGainTry > 0 { return WidgetColors.gain }
    if entry.snapshot.totalGainTry < 0 { return WidgetColors.loss }
    return WidgetColors.textSecondary
  }

  var body: some View {
    ZStack {
      VStack(alignment: .leading, spacing: 0) {
        headerRow

        if entry.snapshot.hasData && !entry.snapshot.totalValueFormatted.isEmpty {
          dataContent
        } else {
          emptyContent
        }

        Spacer(minLength: 0)

        if entry.snapshot.hasData, !entry.snapshot.lastUpdatedFormatted.isEmpty {
          Text(String(format: copy.updated, entry.snapshot.lastUpdatedFormatted))
            .font(.caption2)
            .foregroundStyle(WidgetColors.textTertiary)
            .lineLimit(1)
            .frame(maxWidth: .infinity, alignment: .center)
            .multilineTextAlignment(.center)
        }
      }

      if entry.snapshot.isRefreshing {
        Color(red: 6 / 255, green: 16 / 255, blue: 24 / 255).opacity(0.82)
        VStack(spacing: 8) {
          // Home Screen widgets are static snapshots — ProgressView does not spin.
          ZStack {
            Circle()
              .stroke(WidgetColors.accent.opacity(0.25), lineWidth: 3)
              .frame(width: 28, height: 28)
            Circle()
              .trim(from: 0.08, to: 0.72)
              .stroke(WidgetColors.accent, style: StrokeStyle(lineWidth: 3, lineCap: .round))
              .frame(width: 28, height: 28)
              .rotationEffect(.degrees(-80))
            Image(systemName: "arrow.clockwise")
              .font(.system(size: 11, weight: .bold))
              .foregroundStyle(WidgetColors.accent)
          }
          Text(copy.loading)
            .font(.caption.weight(.bold))
            .foregroundStyle(WidgetColors.textPrimary)
        }
      } else if !entry.snapshot.quotaBlockedMessage.isEmpty {
        Color(red: 6 / 255, green: 16 / 255, blue: 24 / 255).opacity(0.82)
        Text(entry.snapshot.quotaBlockedMessage)
          .font(.caption.weight(.semibold))
          .foregroundStyle(WidgetColors.textPrimary)
          .multilineTextAlignment(.center)
          .padding(.horizontal, 10)
      }
    }
    .padding(.horizontal, 8)
    .padding(.vertical, 6)
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
  }

  private var headerRow: some View {
    HStack(alignment: .center) {
      Text(copy.title)
        .font(.caption)
        .foregroundStyle(WidgetColors.textSecondary)

      Spacer(minLength: 8)

      refreshButton
    }
  }

  private var isCompact: Bool { family == .systemSmall }

  private var dataContent: some View {
    VStack(alignment: .leading, spacing: 0) {
      Text(entry.snapshot.totalValueFormatted)
        .font(isCompact ? .title3.bold() : .title.bold())
        .foregroundStyle(WidgetColors.textPrimary)
        .lineLimit(1)
        .minimumScaleFactor(0.55)
        .padding(.top, isCompact ? 6 : 10)

      HStack(spacing: 4) {
        Text(copy.overall)
          .font(isCompact ? .caption2 : .caption)
          .foregroundStyle(WidgetColors.textSecondary)
        Text(entry.snapshot.totalGainFormatted.isEmpty ? "₺0,00" : entry.snapshot.totalGainFormatted)
          .font((isCompact ? Font.caption2 : Font.caption).weight(.bold))
          .foregroundStyle(overallColor)
          .lineLimit(1)
          .minimumScaleFactor(0.7)
      }
      .padding(.top, isCompact ? 4 : 6)

      HStack(spacing: 4) {
        Text(copy.daily)
          .font(isCompact ? .caption2 : .caption)
          .foregroundStyle(WidgetColors.textSecondary)
        Text(entry.snapshot.dailyChangeFormatted)
          .font((isCompact ? Font.caption2 : Font.caption).weight(.bold))
          .foregroundStyle(dailyColor)
          .lineLimit(1)
          .minimumScaleFactor(0.7)
      }
      .padding(.top, 2)
    }
  }

  private var emptyContent: some View {
    Text(copy.empty)
      .font(.footnote)
      .foregroundStyle(WidgetColors.textSecondary)
      .fixedSize(horizontal: false, vertical: true)
      .padding(.top, 4)
  }

  @ViewBuilder
  private var refreshButton: some View {
    if entry.snapshot.isRefreshing {
      Image(systemName: "arrow.clockwise")
        .font(.system(size: 14, weight: .semibold))
        .foregroundStyle(WidgetColors.accent.opacity(0.55))
        .frame(width: 32, height: 32)
    } else if #available(iOS 17.0, *) {
      Button(intent: RefreshPortfolioIntent()) {
        refreshIcon
      }
      .buttonStyle(.plain)
      .invalidatableContent()
      .accessibilityLabel(copy.refresh)
    } else {
      Link(destination: URL(string: "assettracker://refresh-prices")!) {
        refreshIcon
      }
      .accessibilityLabel(copy.refresh)
    }
  }

  private var refreshIcon: some View {
    Image(systemName: "arrow.clockwise")
      .font(.system(size: 14, weight: .semibold))
      .foregroundStyle(WidgetColors.accent)
      .frame(width: 32, height: 32)
      .contentShape(Rectangle())
  }
}

struct PortfolioWidget: Widget {
  let kind: String = "PortfolioWidget"

  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: PortfolioWidgetProvider()) { entry in
      if #available(iOS 17.0, *) {
        PortfolioWidgetEntryView(entry: entry)
          .containerBackground(for: .widget) {
            WidgetColors.background
          }
      } else {
        PortfolioWidgetEntryView(entry: entry)
          .background(WidgetColors.background)
      }
    }
    .configurationDisplayName("Asset Tracker")
    .description("Portfolio total and quick valuation.")
    .supportedFamilies([.systemSmall, .systemMedium])
    .disableContentMarginsIfAvailable()
  }
}

private extension WidgetConfiguration {
  func disableContentMarginsIfAvailable() -> some WidgetConfiguration {
    if #available(iOS 17.0, *) {
      return contentMarginsDisabled()
    }
    return self
  }
}

@main
struct PortfolioWidgetBundle: WidgetBundle {
  var body: some Widget {
    PortfolioWidget()
  }
}
