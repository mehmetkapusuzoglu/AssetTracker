package com.assettrackermobile.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.view.View
import android.widget.RemoteViews
import com.assettrackermobile.R

class PortfolioWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(
      context: Context,
      appWidgetManager: AppWidgetManager,
      appWidgetIds: IntArray,
  ) {
    updateWidgets(context, appWidgetManager, appWidgetIds)
  }

  override fun onReceive(context: Context, intent: Intent) {
    super.onReceive(context, intent)
    if (intent.action == ACTION_REFRESH) {
      val appContext = context.applicationContext
      val snapshot = WidgetDataStore.read(appContext)
      if (!WidgetDataStore.hasValuationRemaining(appContext)) {
        val message = WidgetDataStore.quotaExhaustedMessage(snapshot.locale)
        WidgetDataStore.setQuotaBlocked(appContext, message)
        android.widget.Toast.makeText(appContext, message, android.widget.Toast.LENGTH_LONG).show()
        return
      }

      // Show loading panel immediately so the tap is visible.
      WidgetDataStore.setRefreshing(appContext, true)

      val pendingResult = goAsync()
      Thread {
        try {
          WidgetPriceRefresher.refresh(appContext)
        } finally {
          pendingResult.finish()
        }
      }.start()
    }
  }

  companion object {
    const val ACTION_REFRESH = "com.assettrackermobile.widget.ACTION_REFRESH"

    fun updateWidgets(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray,
    ) {
      val snapshot = WidgetDataStore.read(context)
      for (widgetId in appWidgetIds) {
        appWidgetManager.updateAppWidget(
            widgetId,
            buildRemoteViews(context, snapshot),
        )
      }
    }

    private fun changeColor(context: Context, value: Float): Int =
        context.getColor(
            when {
              value > 0f -> R.color.widget_gain
              value < 0f -> R.color.widget_loss
              else -> R.color.widget_text_secondary
            },
        )

    private fun buildRemoteViews(context: Context, snapshot: WidgetSnapshot): RemoteViews {
      val views = RemoteViews(context.packageName, R.layout.widget_portfolio)
      val tr = snapshot.locale == "tr"

      views.setTextViewText(
          R.id.widget_title,
          context.getString(if (tr) R.string.widget_title_tr else R.string.widget_title_en),
      )
      views.setContentDescription(
          R.id.widget_valuation_button,
          context.getString(if (tr) R.string.widget_valuation_tr else R.string.widget_valuation_en),
      )
      views.setTextViewText(
          R.id.widget_overall_label,
          context.getString(if (tr) R.string.widget_overall_tr else R.string.widget_overall_en),
      )
      views.setTextViewText(
          R.id.widget_daily_label,
          context.getString(if (tr) R.string.widget_daily_tr else R.string.widget_daily_en),
      )
      views.setTextViewText(
          R.id.widget_loading_text,
          when {
            snapshot.quotaBlockedMessage.isNotBlank() -> snapshot.quotaBlockedMessage
            tr -> context.getString(R.string.widget_loading_tr)
            else -> context.getString(R.string.widget_loading_en)
          },
      )

      if (snapshot.hasData && snapshot.totalValueFormatted.isNotBlank()) {
        views.setTextViewText(R.id.widget_total_value, snapshot.totalValueFormatted)
        views.setViewVisibility(R.id.widget_total_value, View.VISIBLE)
        views.setViewVisibility(R.id.widget_empty_state, View.GONE)
        views.setViewVisibility(R.id.widget_overall_row, View.VISIBLE)
        views.setViewVisibility(R.id.widget_meta_row, View.VISIBLE)

        val overallText =
            snapshot.totalGainFormatted.ifBlank {
              if (tr) "₺0,00" else "₺0.00"
            }
        views.setTextViewText(R.id.widget_overall_change, overallText)
        views.setTextColor(R.id.widget_overall_change, changeColor(context, snapshot.totalGainTry))

        views.setTextViewText(R.id.widget_daily_change, snapshot.dailyChangeFormatted)
        views.setTextColor(R.id.widget_daily_change, changeColor(context, snapshot.dailyChangeTry))

        if (snapshot.lastUpdatedFormatted.isNotBlank()) {
          val updatedTemplate =
              context.getString(
                  if (tr) R.string.widget_updated_tr else R.string.widget_updated_en,
              )
          views.setTextViewText(
              R.id.widget_last_updated,
              String.format(updatedTemplate, snapshot.lastUpdatedFormatted),
          )
        } else {
          views.setTextViewText(R.id.widget_last_updated, "")
        }
      } else {
        views.setViewVisibility(R.id.widget_total_value, View.GONE)
        views.setViewVisibility(R.id.widget_overall_row, View.GONE)
        views.setViewVisibility(R.id.widget_meta_row, View.GONE)
        views.setViewVisibility(R.id.widget_empty_state, View.VISIBLE)
        views.setTextViewText(
            R.id.widget_empty_state,
            context.getString(if (tr) R.string.widget_empty_tr else R.string.widget_empty_en),
        )
      }

      if (snapshot.isRefreshing || snapshot.quotaBlockedMessage.isNotBlank()) {
        views.setViewVisibility(R.id.widget_valuation_button, View.GONE)
        views.setViewVisibility(
            R.id.widget_refresh_progress,
            if (snapshot.isRefreshing) View.VISIBLE else View.GONE,
        )
        views.setViewVisibility(
            R.id.widget_loading_spinner,
            if (snapshot.isRefreshing) View.VISIBLE else View.GONE,
        )
        views.setViewVisibility(R.id.widget_loading_panel, View.VISIBLE)
        views.setOnClickPendingIntent(R.id.widget_refresh_container, null)
      } else {
        views.setViewVisibility(R.id.widget_valuation_button, View.VISIBLE)
        views.setViewVisibility(R.id.widget_refresh_progress, View.GONE)
        views.setViewVisibility(R.id.widget_loading_spinner, View.GONE)
        views.setViewVisibility(R.id.widget_loading_panel, View.GONE)

        val refreshIntent =
            Intent(context, PortfolioWidgetProvider::class.java).apply {
              action = ACTION_REFRESH
            }
        val pendingIntent =
            PendingIntent.getBroadcast(
                context,
                0,
                refreshIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
            )
        views.setOnClickPendingIntent(R.id.widget_refresh_container, pendingIntent)
      }

      return views
    }
  }
}
