package com.assettrackermobile

import com.assettrackermobile.widget.WidgetDataStore
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableMap

class WidgetBridgeModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "WidgetBridge"

  @ReactMethod
  fun updateSnapshot(snapshot: ReadableMap, promise: Promise) {
    try {
      val map =
          buildMap<String, Any?> {
            put(WidgetDataStore.KEY_TOTAL_VALUE_TRY, snapshot.getDouble("totalValueTRY"))
            put(
                WidgetDataStore.KEY_TOTAL_VALUE_FORMATTED,
                snapshot.getString("totalValueFormatted"),
            )
            put(
                WidgetDataStore.KEY_TOTAL_GAIN_TRY,
                if (snapshot.hasKey("totalGainTRY")) snapshot.getDouble("totalGainTRY") else 0.0,
            )
            put(
                WidgetDataStore.KEY_TOTAL_GAIN_FORMATTED,
                if (snapshot.hasKey("totalGainFormatted"))
                    snapshot.getString("totalGainFormatted")
                else "",
            )
            put(WidgetDataStore.KEY_DAILY_CHANGE_TRY, snapshot.getDouble("dailyChangeTRY"))
            put(
                WidgetDataStore.KEY_DAILY_CHANGE_FORMATTED,
                snapshot.getString("dailyChangeFormatted"),
            )
            put(WidgetDataStore.KEY_LAST_UPDATED, snapshot.getString("lastUpdated"))
            put(
                WidgetDataStore.KEY_LAST_UPDATED_FORMATTED,
                snapshot.getString("lastUpdatedFormatted"),
            )
            put(WidgetDataStore.KEY_LOCALE, snapshot.getString("locale"))
            put(WidgetDataStore.KEY_HAS_DATA, snapshot.getBoolean("hasData"))
            put(
                WidgetDataStore.KEY_ASSETS_JSON,
                if (snapshot.hasKey("assetsJson")) snapshot.getString("assetsJson") ?: "[]"
                else "[]",
            )
            if (snapshot.hasKey("remainingValuations")) {
              put(
                  WidgetDataStore.KEY_REMAINING_VALUATIONS,
                  snapshot.getDouble("remainingValuations").toInt(),
              )
            }
            if (snapshot.hasKey("valuationLimit")) {
              put(
                  WidgetDataStore.KEY_VALUATION_LIMIT,
                  snapshot.getDouble("valuationLimit").toInt(),
              )
            }
            if (snapshot.hasKey("valuationDayKey")) {
              put(
                  WidgetDataStore.KEY_VALUATION_DAY_KEY,
                  snapshot.getString("valuationDayKey") ?: "",
              )
            }
          }
      WidgetDataStore.save(reactContext, map)
      promise.resolve(null)
    } catch (e: Exception) {
      promise.reject("widget_update_failed", e.message, e)
    }
  }

  @ReactMethod
  fun drainPendingQuotaConsumes(promise: Promise) {
    try {
      promise.resolve(WidgetDataStore.drainPendingQuotaConsumes(reactContext))
    } catch (e: Exception) {
      promise.reject("widget_drain_quota_failed", e.message, e)
    }
  }
}
