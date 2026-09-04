import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {STORAGE_KEYS} from '@/config';
import {getAllExchangeRates} from '@/services/exchange-rates';
import {fetchMultiplePrices} from '@/services/price-api';
import {
  syncPortfolioFromCloud,
  syncPortfolioToCloud,
} from '@/services/auth-api';
import {markValuationDoneToday} from '@/services/valuation-reminder';
import type {ActivityEvent, Asset, CreateAssetInput} from '@/types';
import {PENDING_MAX_ASSETS, isSameCalendarDay} from '@/types';
import {
  convertFromTRY,
  convertToTRYSync,
  formatCurrencyForDisplay,
  normalizePortfolioAssets,
  backfillDealerBuyQuotes,
  portfolioTotals,
} from '@/utils/pnl';
import {
  calculateAssetBreakdown,
  calculateDateBasedChanges,
  computeComparisons,
  toAssetCalcs,
  type DateBasedChanges,
  type PortfolioComparisons,
} from '@/utils/dashboard-analytics';
import {
  dailyValuationLimitFor,
  maxAssetsFor,
} from '@/utils/membership';
import {
  applyPortfolioImport,
  buildPortfolioExport,
  mergeCloudSyncPreferLocal,
  mergePortfolioAssetsKeepExisting,
  parsePortfolioImport,
  type PortfolioImportMode,
} from '@/utils/portfolio-transfer';
import {makeActivityEvent} from '@/utils/activity';
import {useAuth} from './AuthProvider';
import {useCurrency} from './CurrencyProvider';

const ACTIVITY_LOG_MAX = 200;

type PortfolioContextValue = {
  assets: Asset[];
  activityLog: ActivityEvent[];
  loading: boolean;
  refreshing: boolean;
  exchangeRates: Map<string, number>;
  totals: ReturnType<typeof portfolioTotals>;
  dateChanges: DateBasedChanges;
  comparisons: PortfolioComparisons;
  breakdown: ReturnType<typeof calculateAssetBreakdown>;
  addAsset: (input: CreateAssetInput) => Promise<{ok: boolean; error?: string}>;
  updateAsset: (
    id: string,
    patch: Partial<Asset>,
  ) => Promise<{ok: boolean; error?: string}>;
  deleteAsset: (id: string) => Promise<void>;
  refreshPrices: () => Promise<{
    ok: boolean;
    error?: string;
    previousValue?: number;
    currentValue?: number;
    change?: number;
  }>;
  refreshRates: () => Promise<Map<string, number>>;
  syncCloud: () => Promise<{ok: boolean; error?: string}>;
  clearLocalData: () => Promise<void>;
  importJson: (
    raw: string,
    mode?: PortfolioImportMode,
  ) => Promise<{ok: boolean; count?: number; error?: string}>;
  exportJson: () => string;
  formatDisplay: (value: number, valueCurrency?: string) => string;
  convertToTRY: (amount: number, fromCurrency: string) => number;
  convertFromTry: (amountInTRY: number, toCurrency: string) => number;
  canAddAsset: boolean;
  maxAssets: number;
  remainingValuations: number;
  dailyValuationLimit: number;
  /** Apply membership quota for refreshes performed by the home-screen widget. */
  applyWidgetQuotaConsumes: (count: number) => Promise<void>;
};

const PortfolioContext = createContext<PortfolioContextValue | undefined>(
  undefined,
);

export function PortfolioProvider({children}: {children: React.ReactNode}) {
  const {
    user,
    profile,
    isAdmin,
    isApproved,
    isPending,
    loading: authLoading,
    getIdToken,
    markPriceRefreshed,
  } = useAuth();
  const {currency} = useCurrency();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [activityLog, setActivityLog] = useState<ActivityEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exchangeRates, setExchangeRates] = useState<Map<string, number>>(
    new Map(),
  );
  const [guestRefreshKey, setGuestRefreshKey] = useState<string | null>(null);

  // While Firebase auth/profile is restoring, do not treat the session as guest
  // (avoids flashing the 5-asset guest quota before the real plan loads).
  const isPendingOrGuest =
    !authLoading && (!user || isPending || !isApproved);
  const maxAssets = maxAssetsFor(profile?.role, {
    isAdmin,
    isPendingOrGuest,
    pendingMax: PENDING_MAX_ASSETS,
  });
  const dailyLimit = dailyValuationLimitFor(profile?.role, {
    isAdmin,
    isPendingOrGuest,
  });

  const usedToday = useMemo(() => {
    if (user && profile) {
      if (!isSameCalendarDay(profile.lastPriceRefreshAt)) return 0;
      return profile.priceRefreshCount ?? 0;
    }
    if (guestRefreshKey && isSameCalendarDay(guestRefreshKey)) return 1;
    return 0;
  }, [user, profile, guestRefreshKey]);

  const remainingValuations = Number.isFinite(dailyLimit)
    ? Math.max(0, dailyLimit - usedToday)
    : Number.POSITIVE_INFINITY;

  const persist = useCallback(async (next: Asset[]) => {
    setAssets(next);
    await AsyncStorage.setItem(
      STORAGE_KEYS.portfolioAssets,
      JSON.stringify(next),
    );
  }, []);

  const persistActivity = useCallback(async (next: ActivityEvent[]) => {
    const capped = next.slice(0, ACTIVITY_LOG_MAX);
    setActivityLog(capped);
    await AsyncStorage.setItem(
      STORAGE_KEYS.activityLog,
      JSON.stringify(capped),
    );
  }, []);

  const appendActivity = useCallback(async (event: ActivityEvent) => {
    let next: ActivityEvent[] = [];
    setActivityLog(prev => {
      next = [event, ...prev].slice(0, ACTIVITY_LOG_MAX);
      return next;
    });
    await AsyncStorage.setItem(
      STORAGE_KEYS.activityLog,
      JSON.stringify(next),
    );
  }, []);

  const applyNormalized = useCallback(
    async (list: Asset[], rates: Map<string, number>) => {
      const withGains = normalizePortfolioAssets(list, rates);
      const quoted = await backfillDealerBuyQuotes(withGains, rates);
      await persist(quoted);
      return quoted;
    },
    [persist],
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [stored, rates, guestKey, storedLog] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.portfolioAssets),
          getAllExchangeRates('TRY'),
          AsyncStorage.getItem(STORAGE_KEYS.guestPriceRefresh),
          AsyncStorage.getItem(STORAGE_KEYS.activityLog),
        ]);
        if (cancelled) return;
        setExchangeRates(rates);
        setGuestRefreshKey(guestKey);
        const parsed = stored ? JSON.parse(stored) : [];
        const list: Asset[] = Array.isArray(parsed) ? parsed : [];
        const withGains = normalizePortfolioAssets(list, rates);
        const quoted = await backfillDealerBuyQuotes(withGains, rates);
        if (cancelled) return;
        setAssets(quoted);
        if (quoted.length > 0) {
          await persist(quoted);
        }
        const logParsed = storedLog ? JSON.parse(storedLog) : [];
        setActivityLog(Array.isArray(logParsed) ? logParsed : []);
      } catch (e) {
        console.error(e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const totals = useMemo(
    () => portfolioTotals(assets, exchangeRates),
    [assets, exchangeRates],
  );
  const calcs = useMemo(
    () => toAssetCalcs(assets, exchangeRates),
    [assets, exchangeRates],
  );
  const comparisons = useMemo(() => computeComparisons(calcs), [calcs]);
  const dateChanges = useMemo(
    () => calculateDateBasedChanges(assets, exchangeRates, calcs),
    [assets, exchangeRates, calcs],
  );
  const breakdown = useMemo(
    () => calculateAssetBreakdown(assets),
    [assets],
  );

  const formatDisplay = useCallback(
    (value: number, valueCurrency: string = 'TRY') =>
      formatCurrencyForDisplay(value, valueCurrency, currency, exchangeRates),
    [currency, exchangeRates],
  );

  const convertToTRY = useCallback(
    (amount: number, fromCurrency: string) =>
      convertToTRYSync(amount, fromCurrency, exchangeRates),
    [exchangeRates],
  );

  const convertFromTry = useCallback(
    (amountInTRY: number, toCurrency: string) =>
      convertFromTRY(amountInTRY, toCurrency, exchangeRates),
    [exchangeRates],
  );

  const refreshRates = useCallback(async () => {
    const rates = await getAllExchangeRates('TRY');
    setExchangeRates(rates);
    setAssets(prev => {
      const withGains = normalizePortfolioAssets(prev, rates);
      void backfillDealerBuyQuotes(withGains, rates).then(async quoted => {
        setAssets(quoted);
        await persist(quoted);
      });
      return withGains;
    });
    return rates;
  }, [persist]);

  const addAsset = useCallback(
    async (input: CreateAssetInput) => {
      if (assets.length >= maxAssets) {
        return {ok: false, error: 'auth.limitMaxAssets'};
      }
      const ccy =
        input.type.toLowerCase() === 'crypto'
          ? 'USD'
          : input.purchaseCurrency || 'TRY';
      const asset: Asset = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        type: input.type,
        symbol: input.symbol.trim().toUpperCase(),
        name: input.name.trim(),
        quantity: input.quantity,
        purchasePrice: input.purchasePrice,
        purchaseCurrency: ccy,
        purchaseDate: input.purchaseDate,
        currentPrice: input.purchasePrice,
        currentCurrency: ccy,
        currentValue: input.quantity * input.purchasePrice,
        currentValueInTRY: 0,
        gain: 0,
        gainPercent: 0,
        gainInTRY: 0,
      };
      await applyNormalized([...assets, asset], exchangeRates);
      await appendActivity(
        makeActivityEvent('add', {
          assetId: asset.id,
          type: asset.type,
          symbol: asset.symbol,
          name: asset.name,
          quantity: asset.quantity,
          price: asset.purchasePrice,
          currency: asset.purchaseCurrency,
          date: asset.purchaseDate,
        }),
      );
      return {ok: true};
    },
    [assets, maxAssets, exchangeRates, applyNormalized, appendActivity],
  );

  const updateAsset = useCallback(
    async (id: string, patch: Partial<Asset>) => {
      const prev = assets.find(a => a.id === id);
      await applyNormalized(
        assets.map(a => (a.id === id ? {...a, ...patch} : a)),
        exchangeRates,
      );
      if (prev) {
        await appendActivity(
          makeActivityEvent('edit', {
            assetId: id,
            type: patch.type || prev.type,
            symbol: patch.symbol || prev.symbol,
            name: patch.name || prev.name,
            quantity: patch.quantity ?? prev.quantity,
            price: patch.purchasePrice ?? prev.purchasePrice,
            currency: patch.purchaseCurrency || prev.purchaseCurrency,
          }),
        );
      }
      return {ok: true};
    },
    [assets, exchangeRates, applyNormalized, appendActivity],
  );

  const deleteAsset = useCallback(
    async (id: string) => {
      const prev = assets.find(a => a.id === id);
      await persist(assets.filter(a => a.id !== id));
      if (prev) {
        await appendActivity(
          makeActivityEvent('delete', {
            assetId: id,
            type: prev.type,
            symbol: prev.symbol,
            name: prev.name,
            quantity: prev.quantity,
            price: prev.purchasePrice,
            currency: prev.purchaseCurrency,
          }),
        );
      }
    },
    [assets, persist, appendActivity],
  );

  const refreshPrices = useCallback(async () => {
    if (remainingValuations <= 0) {
      return {ok: false, error: 'auth.limitPriceRefresh'};
    }
    if (assets.length === 0) return {ok: true};

    const previousValue = portfolioTotals(assets, exchangeRates).totalValue;
    setRefreshing(true);
    try {
      const rates = await getAllExchangeRates('TRY');
      setExchangeRates(rates);
      const prices = await fetchMultiplePrices(
        assets.map(a => ({type: a.type, symbol: a.symbol})),
      );

      const updated = assets.map(asset => {
        const key = `${asset.type.toUpperCase()}:${asset.symbol.toUpperCase()}`;
        const price = prices.get(key);
        if (!price) return asset;
        const currentPrice = price.value;
        const buyPrice = price.buyValue > 0 ? price.buyValue : currentPrice;
        const currentCurrency =
          asset.type.toLowerCase() === 'crypto'
            ? 'USD'
            : price.currency || asset.currentCurrency;
        return {
          ...asset,
          currentPrice,
          currentBuyPrice: buyPrice,
          currentCurrency,
          currentValue: asset.quantity * currentPrice,
        };
      });

      const normalized = await applyNormalized(updated, rates);
      const currentValue = portfolioTotals(normalized, rates).totalValue;
      const change = currentValue - previousValue;

      if (user) {
        await markPriceRefreshed();
      } else {
        const key = new Date().toISOString();
        setGuestRefreshKey(key);
        await AsyncStorage.setItem(STORAGE_KEYS.guestPriceRefresh, key);
      }
      await markValuationDoneToday();
      return {ok: true, previousValue, currentValue, change};
    } catch (e) {
      console.error(e);
      return {ok: false, error: 'common.error'};
    } finally {
      setRefreshing(false);
    }
  }, [
    assets,
    exchangeRates,
    user,
    remainingValuations,
    applyNormalized,
    markPriceRefreshed,
  ]);

  const syncCloud = useCallback(async () => {
    const token = await getIdToken();
    if (!token) return {ok: false, error: 'auth.loginRequiredPrice'};
    try {
      const remote = (await syncPortfolioFromCloud(token)) ?? [];
      // Prefer local for shared ids (keep local prices); pull remote-only; keep local-only.
      const merged = mergeCloudSyncPreferLocal(assets, remote);
      const withGains = await applyNormalized(merged, exchangeRates);
      // Push merged set so Firebase gets local-only + local prices for shared ids.
      await syncPortfolioToCloud(token, withGains);
      await appendActivity(
        makeActivityEvent('sync', {
          type: 'portfolio',
          symbol: 'CLOUD',
          name: 'Cloud sync',
          note:
            remote.length > 0
              ? `pull+merge+push (${assets.length} local, ${remote.length} remote → ${withGains.length})`
              : 'push',
        }),
      );
      return {ok: true};
    } catch {
      return {ok: false, error: 'common.error'};
    }
  }, [getIdToken, assets, exchangeRates, applyNormalized, appendActivity]);

  const clearLocalData = useCallback(async () => {
    await persist([]);
    await persistActivity([]);
    await AsyncStorage.multiRemove([
      STORAGE_KEYS.guestPriceRefresh,
      STORAGE_KEYS.lastValuationDate,
    ]);
  }, [persist, persistActivity]);

  const importJson = useCallback(
    async (raw: string, mode: PortfolioImportMode = 'merge') => {
      try {
        const incoming = parsePortfolioImport(raw);
        const merged =
          mode === 'replace'
            ? applyPortfolioImport(assets, incoming, 'replace')
            : mergePortfolioAssetsKeepExisting(assets, incoming);
        if (merged.length > maxAssets) {
          return {ok: false, error: 'auth.limitMaxAssets'};
        }
        await applyNormalized(merged, exchangeRates);
        await appendActivity(
          makeActivityEvent('import', {
            type: 'portfolio',
            symbol: 'IMPORT',
            name: 'JSON import',
            quantity: incoming.length,
            note: mode,
          }),
        );
        return {ok: true, count: incoming.length};
      } catch {
        return {ok: false, error: 'common.error'};
      }
    },
    [assets, maxAssets, exchangeRates, applyNormalized, appendActivity],
  );

  const exportJson = useCallback(() => {
    return JSON.stringify(buildPortfolioExport(assets), null, 2);
  }, [assets]);

  const applyWidgetQuotaConsumes = useCallback(
    async (count: number) => {
      const n = Math.max(0, Math.floor(count));
      if (n <= 0) {
        return;
      }
      if (user) {
        await markPriceRefreshed(n);
      } else {
        const key = new Date().toISOString();
        setGuestRefreshKey(key);
        await AsyncStorage.setItem(STORAGE_KEYS.guestPriceRefresh, key);
      }
      await markValuationDoneToday();
    },
    [user, markPriceRefreshed],
  );

  const value = useMemo<PortfolioContextValue>(
    () => ({
      assets,
      activityLog,
      loading,
      refreshing,
      exchangeRates,
      totals,
      dateChanges,
      comparisons,
      breakdown,
      addAsset,
      updateAsset,
      deleteAsset,
      refreshPrices,
      refreshRates,
      syncCloud,
      clearLocalData,
      importJson,
      exportJson,
      formatDisplay,
      convertToTRY,
      convertFromTry,
      canAddAsset: assets.length < maxAssets,
      maxAssets,
      remainingValuations,
      dailyValuationLimit: dailyLimit,
      applyWidgetQuotaConsumes,
    }),
    [
      assets,
      activityLog,
      loading,
      refreshing,
      exchangeRates,
      totals,
      dateChanges,
      comparisons,
      breakdown,
      addAsset,
      updateAsset,
      deleteAsset,
      refreshPrices,
      refreshRates,
      syncCloud,
      clearLocalData,
      importJson,
      exportJson,
      formatDisplay,
      convertToTRY,
      convertFromTry,
      maxAssets,
      remainingValuations,
      dailyLimit,
      applyWidgetQuotaConsumes,
    ],
  );

  return (
    <PortfolioContext.Provider value={value}>
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio() {
  const ctx = useContext(PortfolioContext);
  if (!ctx) {
    throw new Error('usePortfolio must be used within PortfolioProvider');
  }
  return ctx;
}
