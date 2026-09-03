package com.assettrackermobile.widget

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.SharedPreferences
import org.json.JSONArray

object WidgetDataStore {
  const val PREFS_NAME = "asset_tracker_widget"
  const val KEY_TOTAL_VALUE_TRY = "totalValueTRY"
  const val KEY_TOTAL_VALUE_FORMATTED = "totalValueFormatted"
  const val KEY_TOTAL_GAIN_TRY = "totalGainTRY"
  const val KEY_TOTAL_GAIN_FORMATTED = "totalGainFormatted"
  const val KEY_DAILY_CHANGE_TRY = "dailyChangeTRY"
  const val KEY_DAILY_CHANGE_FORMATTED = "dailyChangeFormatted"
  const val KEY_LAST_UPDATED = "lastUpdated"
  const val KEY_LAST_UPDATED_FORMATTED = "lastUpdatedFormatted"
  const val KEY_LOCALE = "locale"
  const val KEY_HAS_DATA = "hasData"
  const val KEY_ASSETS_JSON = "assetsJson"
  const val KEY_IS_REFRESHING = "isRefreshing"

  private fun prefs(context: Context): SharedPreferences =
      context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

  fun save(context: Context, snapshot: Map<String, Any?>) {
    prefs(context).edit().apply {
      putFloat(
          KEY_TOTAL_VALUE_TRY,
          (snapshot[KEY_TOTAL_VALUE_TRY] as? Double)?.toFloat() ?: 0f,
      )
      putString(
          KEY_TOTAL_VALUE_FORMATTED,
          snapshot[KEY_TOTAL_VALUE_FORMATTED] as? String ?: "",
      )
      putFloat(
          KEY_TOTAL_GAIN_TRY,
          (snapshot[KEY_TOTAL_GAIN_TRY] as? Double)?.toFloat() ?: 0f,
      )
      putString(
          KEY_TOTAL_GAIN_FORMATTED,
          snapshot[KEY_TOTAL_GAIN_FORMATTED] as? String ?: "",
      )
      putFloat(
          KEY_DAILY_CHANGE_TRY,
          (snapshot[KEY_DAILY_CHANGE_TRY] as? Double)?.toFloat() ?: 0f,
      )
      putString(
          KEY_DAILY_CHANGE_FORMATTED,
          snapshot[KEY_DAILY_CHANGE_FORMATTED] as? String ?: "",
      )
      putString(KEY_LAST_UPDATED, snapshot[KEY_LAST_UPDATED] as? String ?: "")
      putString(
          KEY_LAST_UPDATED_FORMATTED,
          snapshot[KEY_LAST_UPDATED_FORMATTED] as? String ?: "",
      )
      putString(KEY_LOCALE, snapshot[KEY_LOCALE] as? String ?: "tr")
      putBoolean(KEY_HAS_DATA, snapshot[KEY_HAS_DATA] as? Boolean ?: false)
      putString(KEY_ASSETS_JSON, snapshot[KEY_ASSETS_JSON] as? String ?: "[]")
      apply()
    }
    requestUpdate(context)
  }

  fun saveSnapshotOnly(context: Context, snapshot: Map<String, Any?>) {
    prefs(context).edit().apply {
      if (snapshot.containsKey(KEY_TOTAL_VALUE_TRY)) {
        putFloat(
            KEY_TOTAL_VALUE_TRY,
            (snapshot[KEY_TOTAL_VALUE_TRY] as? Double)?.toFloat() ?: 0f,
        )
      }
      if (snapshot.containsKey(KEY_TOTAL_VALUE_FORMATTED)) {
        putString(
            KEY_TOTAL_VALUE_FORMATTED,
            snapshot[KEY_TOTAL_VALUE_FORMATTED] as? String ?: "",
        )
      }
      if (snapshot.containsKey(KEY_TOTAL_GAIN_TRY)) {
        putFloat(
            KEY_TOTAL_GAIN_TRY,
            (snapshot[KEY_TOTAL_GAIN_TRY] as? Double)?.toFloat() ?: 0f,
        )
      }
      if (snapshot.containsKey(KEY_TOTAL_GAIN_FORMATTED)) {
        putString(
            KEY_TOTAL_GAIN_FORMATTED,
            snapshot[KEY_TOTAL_GAIN_FORMATTED] as? String ?: "",
        )
      }
      if (snapshot.containsKey(KEY_DAILY_CHANGE_TRY)) {
        putFloat(
            KEY_DAILY_CHANGE_TRY,
            (snapshot[KEY_DAILY_CHANGE_TRY] as? Double)?.toFloat() ?: 0f,
        )
      }
      if (snapshot.containsKey(KEY_DAILY_CHANGE_FORMATTED)) {
        putString(
            KEY_DAILY_CHANGE_FORMATTED,
            snapshot[KEY_DAILY_CHANGE_FORMATTED] as? String ?: "",
        )
      }
      if (snapshot.containsKey(KEY_LAST_UPDATED)) {
        putString(KEY_LAST_UPDATED, snapshot[KEY_LAST_UPDATED] as? String ?: "")
      }
      if (snapshot.containsKey(KEY_LAST_UPDATED_FORMATTED)) {
        putString(
            KEY_LAST_UPDATED_FORMATTED,
            snapshot[KEY_LAST_UPDATED_FORMATTED] as? String ?: "",
        )
      }
      if (snapshot.containsKey(KEY_HAS_DATA)) {
        putBoolean(KEY_HAS_DATA, snapshot[KEY_HAS_DATA] as? Boolean ?: false)
      }
      apply()
    }
    requestUpdate(context)
  }

  fun setRefreshing(context: Context, refreshing: Boolean) {
    prefs(context).edit().putBoolean(KEY_IS_REFRESHING, refreshing).apply()
    requestUpdate(context)
  }

  fun read(context: Context): WidgetSnapshot {
    val stored = prefs(context)
    return WidgetSnapshot(
        totalValueFormatted = stored.getString(KEY_TOTAL_VALUE_FORMATTED, "") ?: "",
        totalGainFormatted = stored.getString(KEY_TOTAL_GAIN_FORMATTED, "") ?: "",
        totalGainTry = stored.getFloat(KEY_TOTAL_GAIN_TRY, 0f),
        dailyChangeFormatted = stored.getString(KEY_DAILY_CHANGE_FORMATTED, "") ?: "",
        dailyChangeTry = stored.getFloat(KEY_DAILY_CHANGE_TRY, 0f),
        lastUpdatedFormatted = stored.getString(KEY_LAST_UPDATED_FORMATTED, "") ?: "",
        locale = stored.getString(KEY_LOCALE, "tr") ?: "tr",
        hasData = stored.getBoolean(KEY_HAS_DATA, false),
        isRefreshing = stored.getBoolean(KEY_IS_REFRESHING, false),
    )
  }

  fun readTotalValueTry(context: Context): Double =
      prefs(context).getFloat(KEY_TOTAL_VALUE_TRY, 0f).toDouble()

  fun readTotalGainTry(context: Context): Double =
      prefs(context).getFloat(KEY_TOTAL_GAIN_TRY, 0f).toDouble()

  fun readAssets(context: Context): List<WidgetAssetRecord> {
    val json = prefs(context).getString(KEY_ASSETS_JSON, "[]") ?: "[]"
    return try {
      val array = JSONArray(json)
      buildList {
        for (i in 0 until array.length()) {
          val item = array.getJSONObject(i)
          add(
              WidgetAssetRecord(
                  type = item.optString("type", ""),
                  symbol = item.optString("symbol", ""),
                  quantity = item.optDouble("quantity", 0.0),
              ),
          )
        }
      }.filter { it.type.isNotBlank() && it.symbol.isNotBlank() && it.quantity > 0 }
    } catch (_: Exception) {
      emptyList()
    }
  }

  fun requestUpdate(context: Context) {
    val manager = AppWidgetManager.getInstance(context)
    val component = ComponentName(context, PortfolioWidgetProvider::class.java)
    val ids = manager.getAppWidgetIds(component)
    if (ids.isEmpty()) {
      return
    }
    PortfolioWidgetProvider.updateWidgets(context, manager, ids)
  }
}

data class WidgetSnapshot(
    val totalValueFormatted: String,
    val totalGainFormatted: String,
    val totalGainTry: Float,
    val dailyChangeFormatted: String,
    val dailyChangeTry: Float,
    val lastUpdatedFormatted: String,
    val locale: String,
    val hasData: Boolean,
    val isRefreshing: Boolean,
)

data class WidgetAssetRecord(
    val type: String,
    val symbol: String,
    val quantity: Double,
)
