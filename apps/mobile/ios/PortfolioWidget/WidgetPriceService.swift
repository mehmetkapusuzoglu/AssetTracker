import Foundation

enum WidgetPriceService {
  private static let apiPrimary = "https://www.assettracker.com.tr"
  private static let apiFallback = "https://asset-tracker-sooty.vercel.app"

  private struct BulkAssetPayload: Codable {
    let type: String
    let symbol: String
  }

  private struct BulkRequest: Codable {
    let assets: [BulkAssetPayload]
  }

  private struct BulkResponse: Codable {
    let prices: [PriceItem]?
  }

  private struct PriceItem: Codable {
    let type: String
    let symbol: String
    let price: PriceDetail
  }

  private struct PriceDetail: Codable {
    let value: Double
    let currency: String
  }

  private struct RatesResponse: Codable {
    let rates: [String: Double]?
  }

  static func refresh() async {
    let snapshot = WidgetSnapshotData.load()
    guard snapshot.hasData else {
      WidgetSharedStore.endRefresh()
      return
    }

    guard WidgetSharedStore.hasValuationRemaining() else {
      let message = WidgetSharedStore.quotaExhaustedMessage(locale: snapshot.locale)
      WidgetSharedStore.endRefresh()
      WidgetSharedStore.setQuotaBlockedMessage(message)
      return
    }

    let assets = WidgetSharedStore.readAssets()
    guard !assets.isEmpty else {
      WidgetSharedStore.endRefresh()
      return
    }

    let previousTotal = WidgetSharedStore.readTotalValueTry()
    let previousGain = WidgetSharedStore.readTotalGainTry()

    do {
      let rates = try await fetchExchangeRates()
      let prices = try await fetchBulkPrices(assets: assets)
      let totalTry = computeTotalTry(assets: assets, prices: prices, rates: rates)
      let changeTry = totalTry - previousTotal
      let totalGainTry = previousGain + changeTry
      let locale = snapshot.locale
      let now = Date()
      let iso = ISO8601DateFormatter().string(from: now)
      let formattedTotal = formatTry(totalTry, locale: locale)
      let formattedChange = formatSignedChange(
        changeTry,
        formatted: formatTry(abs(changeTry), locale: locale)
      )
      let formattedGain = formatSignedChange(
        totalGainTry,
        formatted: formatTry(abs(totalGainTry), locale: locale)
      )
      let formattedUpdated = formatTimestamp(now, locale: locale)

      // Clears isRefreshing atomically with the new snapshot.
      WidgetSharedStore.saveRefreshResult(
        totalTry: totalTry,
        totalFormatted: formattedTotal,
        totalGainTry: totalGainTry,
        totalGainFormatted: formattedGain,
        changeTry: changeTry,
        changeFormatted: formattedChange,
        lastUpdated: iso,
        lastUpdatedFormatted: formattedUpdated
      )
      WidgetSharedStore.consumeOneValuation()
      WidgetSharedStore.clearQuotaBlockedMessage()
    } catch {
      // Keep previous snapshot on failure, but always leave loading state.
      WidgetSharedStore.endRefresh()
    }
  }

  private static func computeTotalTry(
    assets: [WidgetAsset],
    prices: [String: (value: Double, currency: String)],
    rates: [String: Double]
  ) -> Double {
    var total = 0.0
    for asset in assets {
      let key = "\(asset.type.uppercased()):\(asset.symbol.uppercased())"
      guard let quote = prices[key] else { continue }
      let valueInQuoteCurrency = asset.quantity * quote.value
      total += convertToTry(amount: valueInQuoteCurrency, fromCurrency: quote.currency, rates: rates)
    }
    return total
  }

  private static func convertToTry(
    amount: Double,
    fromCurrency: String,
    rates: [String: Double]
  ) -> Double {
    if fromCurrency.uppercased() == "TRY" {
      return amount
    }
    if let rate = rates["\(fromCurrency.uppercased())_TRY"], rate > 0 {
      return amount * rate
    }
    return amount
  }

  private static func fetchBulkPrices(
    assets: [WidgetAsset]
  ) async throws -> [String: (value: Double, currency: String)] {
    var seen = Set<String>()
    let unique =
      assets.filter { asset in
        let key = "\(asset.type.uppercased()):\(asset.symbol.uppercased())"
        return seen.insert(key).inserted
      }

    let payload = BulkRequest(
      assets: unique.map {
        BulkAssetPayload(type: $0.type.uppercased(), symbol: $0.symbol.uppercased())
      }
    )
    let body = try JSONEncoder().encode(payload)
    let data = try await requestData(method: "POST", path: "/api/v1/prices/bulk", body: body)
    let response = try JSONDecoder().decode(BulkResponse.self, from: data)

    var prices: [String: (value: Double, currency: String)] = [:]
    for item in response.prices ?? [] {
      guard item.price.value > 0 else { continue }
      let key = "\(item.type.uppercased()):\(item.symbol.uppercased())"
      prices[key] = (item.price.value, item.price.currency)
    }
    return prices
  }

  private static func fetchExchangeRates() async throws -> [String: Double] {
    let data = try await requestData(
      method: "GET",
      path: "/api/v1/exchange-rates/all?base=TRY",
      body: nil
    )
    let response = try JSONDecoder().decode(RatesResponse.self, from: data)
    return response.rates ?? [:]
  }

  private static func requestData(method: String, path: String, body: Data?) async throws -> Data {
    var lastError: Error = URLError(.unknown)
    for base in [apiPrimary, apiFallback] {
      guard let url = URL(string: "\(base)\(path)") else { continue }
      var request = URLRequest(url: url)
      request.httpMethod = method
      request.setValue("application/json", forHTTPHeaderField: "Content-Type")
      request.setValue("application/json", forHTTPHeaderField: "Accept")
      request.timeoutInterval = 45
      if let body {
        request.httpBody = body
      }
      do {
        let (data, response) = try await URLSession.shared.data(for: request)
        if let http = response as? HTTPURLResponse, (200 ..< 300).contains(http.statusCode) {
          return data
        }
      } catch {
        lastError = error
      }
    }
    throw lastError
  }

  private static func formatTry(_ value: Double, locale: String) -> String {
    let formatter = NumberFormatter()
    formatter.numberStyle = .currency
    formatter.currencyCode = "TRY"
    formatter.locale = Locale(identifier: locale == "tr" ? "tr_TR" : "en_US")
    formatter.minimumFractionDigits = 2
    formatter.maximumFractionDigits = 2
    return formatter.string(from: NSNumber(value: value)) ?? "₺\(value)"
  }

  private static func formatSignedChange(_ value: Double, formatted: String) -> String {
    if value > 0, !formatted.hasPrefix("+") {
      return "+\(formatted)"
    }
    if value < 0, !formatted.hasPrefix("-") {
      return "-\(formatted)"
    }
    return formatted
  }

  private static func formatTimestamp(_ date: Date, locale: String) -> String {
    let formatter = DateFormatter()
    formatter.locale = Locale(identifier: locale == "tr" ? "tr_TR" : "en_US")
    formatter.setLocalizedDateFormatFromTemplate("MdHm")
    return formatter.string(from: date)
  }
}
