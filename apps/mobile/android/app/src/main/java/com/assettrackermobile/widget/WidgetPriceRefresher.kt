package com.assettrackermobile.widget

import android.content.Context
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.text.NumberFormat
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.concurrent.TimeUnit

object WidgetPriceRefresher {
  private const val API_PRIMARY = "https://www.assettracker.com.tr"
  private const val API_FALLBACK = "https://asset-tracker-sooty.vercel.app"

  private val client =
      OkHttpClient.Builder()
          .connectTimeout(20, TimeUnit.SECONDS)
          .readTimeout(45, TimeUnit.SECONDS)
          .build()

  fun refresh(context: Context) {
    val snapshot = WidgetDataStore.read(context)
    if (!snapshot.hasData) {
      WidgetDataStore.setRefreshing(context, false)
      return
    }

    if (!WidgetDataStore.hasValuationRemaining(context)) {
      val message = WidgetDataStore.quotaExhaustedMessage(snapshot.locale)
      WidgetDataStore.setQuotaBlocked(context, message)
      return
    }

    val assets = WidgetDataStore.readAssets(context)
    if (assets.isEmpty()) {
      WidgetDataStore.setRefreshing(context, false)
      return
    }

    WidgetDataStore.setRefreshing(context, true)

    try {
      val previousTotal = WidgetDataStore.readTotalValueTry(context)
      val previousGain = WidgetDataStore.readTotalGainTry(context)
      val rates = fetchExchangeRates()
      val prices = fetchBulkPrices(assets)
      val totalTry = computeTotalTry(assets, prices, rates)
      val changeTry = totalTry - previousTotal
      val totalGainTry = previousGain + changeTry
      val locale = snapshot.locale
      val now = Date()
      val iso = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US).format(now)
      val formattedTotal = formatTry(totalTry, locale)
      val formattedChange = formatSignedChange(changeTry, formatTry(kotlin.math.abs(changeTry), locale))
      val formattedGain =
          formatSignedChange(totalGainTry, formatTry(kotlin.math.abs(totalGainTry), locale))
      val formattedUpdated = formatTimestamp(now, locale)

      WidgetDataStore.saveSnapshotOnly(
          context,
          mapOf(
              WidgetDataStore.KEY_TOTAL_VALUE_TRY to totalTry,
              WidgetDataStore.KEY_TOTAL_VALUE_FORMATTED to formattedTotal,
              WidgetDataStore.KEY_TOTAL_GAIN_TRY to totalGainTry,
              WidgetDataStore.KEY_TOTAL_GAIN_FORMATTED to formattedGain,
              WidgetDataStore.KEY_DAILY_CHANGE_TRY to changeTry,
              WidgetDataStore.KEY_DAILY_CHANGE_FORMATTED to formattedChange,
              WidgetDataStore.KEY_LAST_UPDATED to iso,
              WidgetDataStore.KEY_LAST_UPDATED_FORMATTED to formattedUpdated,
              WidgetDataStore.KEY_HAS_DATA to true,
          ),
      )
      WidgetDataStore.consumeOneValuation(context)
      WidgetDataStore.clearQuotaBlocked(context)
    } finally {
      WidgetDataStore.setRefreshing(context, false)
    }
  }

  private fun computeTotalTry(
      assets: List<WidgetAssetRecord>,
      prices: Map<String, PriceQuote>,
      rates: Map<String, Double>,
  ): Double {
    var total = 0.0
    for (asset in assets) {
      val key = "${asset.type.uppercase()}:${asset.symbol.uppercase()}"
      val quote = prices[key] ?: continue
      val valueInQuoteCurrency = asset.quantity * quote.value
      total += convertToTry(valueInQuoteCurrency, quote.currency, rates)
    }
    return total
  }

  private fun convertToTry(amount: Double, fromCurrency: String, rates: Map<String, Double>): Double {
    if (fromCurrency.uppercase() == "TRY") {
      return amount
    }
    val rate = rates["${fromCurrency.uppercase()}_TRY"]
    return if (rate != null && rate > 0) amount * rate else amount
  }

  private data class PriceQuote(val value: Double, val currency: String)

  private fun fetchBulkPrices(assets: List<WidgetAssetRecord>): Map<String, PriceQuote> {
    val unique =
        assets
            .map { "${it.type.uppercase()}:${it.symbol.uppercase()}" to it }
            .distinctBy { it.first }
            .map { it.second }

    val body =
        JSONObject()
            .put(
                "assets",
                JSONArray().apply {
                  unique.forEach { asset ->
                    put(
                        JSONObject()
                            .put("type", asset.type.uppercase())
                            .put("symbol", asset.symbol.uppercase()),
                    )
                  }
                },
            )
            .toString()

    val responseBody = postJson("/api/v1/prices/bulk", body) ?: return emptyMap()
    val prices = mutableMapOf<String, PriceQuote>()
    try {
      val json = JSONObject(responseBody)
      val array = json.optJSONArray("prices") ?: return prices
      for (i in 0 until array.length()) {
        val item = array.getJSONObject(i)
        val type = item.optString("type", "")
        val symbol = item.optString("symbol", "")
        val price = item.optJSONObject("price") ?: continue
        val value = price.optDouble("value", 0.0)
        if (value <= 0) continue
        val currency = price.optString("currency", "TRY")
        prices["${type.uppercase()}:${symbol.uppercase()}"] = PriceQuote(value, currency)
      }
    } catch (_: Exception) {
      // ignore parse errors
    }
    return prices
  }

  private fun fetchExchangeRates(): Map<String, Double> {
    val responseBody = getJson("/api/v1/exchange-rates/all?base=TRY") ?: return emptyMap()
    val rates = mutableMapOf<String, Double>()
    try {
      val json = JSONObject(responseBody)
      val obj = json.optJSONObject("rates") ?: return rates
      val keys = obj.keys()
      while (keys.hasNext()) {
        val key = keys.next()
        rates[key] = obj.optDouble(key, 0.0)
      }
    } catch (_: Exception) {
      // ignore parse errors
    }
    return rates
  }

  private fun getJson(path: String): String? = requestJson("GET", path, null)

  private fun postJson(path: String, body: String): String? = requestJson("POST", path, body)

  private fun requestJson(method: String, path: String, body: String?): String? {
    for (base in listOf(API_PRIMARY, API_FALLBACK)) {
      try {
        val builder =
            Request.Builder()
                .url("$base$path")
                .header("Content-Type", "application/json")
                .header("Accept", "application/json")
        if (method == "POST" && body != null) {
          builder.post(body.toRequestBody("application/json".toMediaType()))
        } else {
          builder.get()
        }
        client.newCall(builder.build()).execute().use { response ->
          if (response.isSuccessful) {
            return response.body?.string()
          }
        }
      } catch (_: Exception) {
        // try fallback
      }
    }
    return null
  }

  private fun formatTry(value: Double, locale: String): String {
    val fmt =
        NumberFormat.getCurrencyInstance(
            if (locale == "tr") Locale("tr", "TR") else Locale.US,
        )
    fmt.currency = java.util.Currency.getInstance("TRY")
    fmt.minimumFractionDigits = 2
    fmt.maximumFractionDigits = 2
    return fmt.format(value)
  }

  private fun formatSignedChange(value: Double, formatted: String): String {
    if (value > 0 && !formatted.startsWith("+")) {
      return "+$formatted"
    }
    if (value < 0 && !formatted.startsWith("-")) {
      return "-$formatted"
    }
    return formatted
  }

  private fun formatTimestamp(date: Date, locale: String): String {
    val pattern = if (locale == "tr") "d MMM HH:mm" else "MMM d, HH:mm"
    return SimpleDateFormat(pattern, if (locale == "tr") Locale("tr", "TR") else Locale.US)
        .format(date)
  }
}
