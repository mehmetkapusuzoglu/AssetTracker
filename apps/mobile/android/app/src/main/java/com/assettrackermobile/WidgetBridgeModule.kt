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
          mapOf(
              WidgetDataStore.KEY_TOTAL_VALUE_TRY to snapshot.getDouble("totalValueTRY"),
              WidgetDataStore.KEY_TOTAL_VALUE_FORMATTED to
                  snapshot.getString("totalValueFormatted"),
              WidgetDataStore.KEY_TOTAL_GAIN_TRY to
                  if (snapshot.hasKey("totalGainTRY")) snapshot.getDouble("totalGainTRY") else 0.0,
              WidgetDataStore.KEY_TOTAL_GAIN_FORMATTED to
                  if (snapshot.hasKey("totalGainFormatted"))
                      snapshot.getString("totalGainFormatted")
                  else "",
              WidgetDataStore.KEY_DAILY_CHANGE_TRY to snapshot.getDouble("dailyChangeTRY"),
              WidgetDataStore.KEY_DAILY_CHANGE_FORMATTED to
                  snapshot.getString("dailyChangeFormatted"),
              WidgetDataStore.KEY_LAST_UPDATED to snapshot.getString("lastUpdated"),
              WidgetDataStore.KEY_LAST_UPDATED_FORMATTED to
                  snapshot.getString("lastUpdatedFormatted"),
              WidgetDataStore.KEY_LOCALE to snapshot.getString("locale"),
              WidgetDataStore.KEY_HAS_DATA to snapshot.getBoolean("hasData"),
              WidgetDataStore.KEY_ASSETS_JSON to
                  if (snapshot.hasKey("assetsJson")) snapshot.getString("assetsJson") ?: "[]"
                  else "[]",
          )
      WidgetDataStore.save(reactContext, map)
      promise.resolve(null)
    } catch (e: Exception) {
      promise.reject("widget_update_failed", e.message, e)
    }
  }
}
