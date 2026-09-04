import {useCallback, useEffect, useRef} from 'react';
import {AppState, Linking} from 'react-native';
import {usePortfolio} from '@/store/PortfolioProvider';
import {useI18n} from '@/store/I18nProvider';
import {
  buildWidgetAssetsJson,
  drainPendingQuotaConsumes,
  encodeValuationQuota,
  isWidgetRefreshDeepLink,
  updateWidgetSnapshot,
  widgetBridgeSupported,
} from '@/services/widget-bridge';
import {
  consumeWidgetAutoRefresh,
  requestOpenPortfolio,
  subscribeWidgetAutoRefresh,
} from '@/navigation/navigationRef';

function formatSignedChange(value: number, formatted: string): string {
  if (value > 0 && !formatted.startsWith('+')) {
    return `+${formatted}`;
  }
  return formatted;
}

function formatWidgetTimestamp(iso: string, locale: string): string {
  try {
    return new Date(iso).toLocaleString(locale === 'tr' ? 'tr-TR' : 'en-US', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

/** Keeps home-screen widget data in sync and handles widget deep-link refresh. */
export function WidgetSync() {
  const {
    assets,
    loading,
    refreshing,
    totals,
    dateChanges,
    refreshPrices,
    formatDisplay,
    remainingValuations,
    dailyValuationLimit,
    applyWidgetQuotaConsumes,
  } = usePortfolio();
  const {language} = useI18n();
  const autoRefreshRunning = useRef(false);
  const drainingQuota = useRef(false);

  const pushSnapshot = useCallback(
    async (lastUpdated = new Date().toISOString()) => {
      if (!widgetBridgeSupported) {
        return;
      }
      const totalValueFormatted = formatDisplay(totals.totalValue, 'TRY');
      const totalGainFormatted = formatSignedChange(
        totals.totalGain,
        formatDisplay(totals.totalGain, 'TRY'),
      );
      const dailyChangeFormatted = formatSignedChange(
        dateChanges.daily.change,
        formatDisplay(dateChanges.daily.change, 'TRY'),
      );
      const quota = encodeValuationQuota(
        remainingValuations,
        dailyValuationLimit,
      );
      await updateWidgetSnapshot({
        totalValueTRY: totals.totalValue,
        totalValueFormatted,
        totalGainTRY: totals.totalGain,
        totalGainFormatted,
        dailyChangeTRY: dateChanges.daily.change,
        dailyChangeFormatted,
        lastUpdated,
        lastUpdatedFormatted: formatWidgetTimestamp(lastUpdated, language),
        locale: language,
        hasData: assets.length > 0,
        assetsJson: buildWidgetAssetsJson(assets),
        ...quota,
      });
    },
    [
      assets,
      dailyValuationLimit,
      dateChanges.daily.change,
      formatDisplay,
      language,
      remainingValuations,
      totals.totalGain,
      totals.totalValue,
    ],
  );

  const reconcileWidgetQuota = useCallback(async () => {
    if (!widgetBridgeSupported || drainingQuota.current || loading) {
      return;
    }
    drainingQuota.current = true;
    try {
      const pending = await drainPendingQuotaConsumes();
      if (pending > 0) {
        await applyWidgetQuotaConsumes(pending);
      }
      await pushSnapshot();
    } finally {
      drainingQuota.current = false;
    }
  }, [applyWidgetQuotaConsumes, loading, pushSnapshot]);

  useEffect(() => {
    if (loading) {
      return;
    }
    void reconcileWidgetQuota();
  }, [loading, reconcileWidgetQuota]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        void reconcileWidgetQuota();
      }
    });
    return () => sub.remove();
  }, [reconcileWidgetQuota]);

  const runAutoRefresh = useCallback(async () => {
    if (autoRefreshRunning.current || refreshing) {
      return;
    }
    autoRefreshRunning.current = true;
    try {
      requestOpenPortfolio({refreshNudge: false});
      const result = await refreshPrices();
      if (result.ok) {
        await pushSnapshot(new Date().toISOString());
      }
    } finally {
      autoRefreshRunning.current = false;
    }
  }, [pushSnapshot, refreshPrices, refreshing]);

  useEffect(() => {
    return subscribeWidgetAutoRefresh(() => {
      if (!loading && consumeWidgetAutoRefresh()) {
        void runAutoRefresh();
      }
    });
  }, [loading, runAutoRefresh]);

  useEffect(() => {
    if (!loading && consumeWidgetAutoRefresh()) {
      void runAutoRefresh();
    }
  }, [loading, runAutoRefresh]);

  useEffect(() => {
    const handleUrl = (url: string) => {
      if (isWidgetRefreshDeepLink(url)) {
        requestOpenPortfolio({refreshNudge: false, autoRefresh: true});
      }
    };

    void Linking.getInitialURL().then(url => {
      if (url) {
        handleUrl(url);
      }
    });

    const sub = Linking.addEventListener('url', event => handleUrl(event.url));
    return () => sub.remove();
  }, []);

  return null;
}
