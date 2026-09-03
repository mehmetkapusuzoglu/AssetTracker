import {useCallback, useEffect, useRef} from 'react';
import {Linking} from 'react-native';
import {usePortfolio} from '@/store/PortfolioProvider';
import {useI18n} from '@/store/I18nProvider';
import {
  buildWidgetAssetsJson,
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
  } = usePortfolio();
  const {language} = useI18n();
  const autoRefreshRunning = useRef(false);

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
      });
    },
    [
      assets,
      dateChanges.daily.change,
      formatDisplay,
      language,
      totals.totalGain,
      totals.totalValue,
    ],
  );

  useEffect(() => {
    if (loading) {
      return;
    }
    void pushSnapshot();
  }, [loading, pushSnapshot]);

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
