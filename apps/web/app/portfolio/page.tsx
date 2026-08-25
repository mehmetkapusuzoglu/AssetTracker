'use client';

import { useState, useEffect, useCallback, useRef, useMemo, type ChangeEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useI18n } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';
import { useCurrency } from '@/lib/currency';
import { useAuth } from '@/lib/auth';
import { isSameCalendarDay, localCalendarDateKey, PENDING_MAX_ASSETS } from '@/lib/firebase/types';
import { dailyValuationLimitFor, maxAssetsFor } from '@/lib/membership';
import { Navigation } from '@/components/Navigation';
import { fetchMultiplePrices, PriceWithCurrency } from '@/lib/price-api';
import { getAllExchangeRates, getExchangeRate } from '@/lib/exchange-rates';
import { searchStockSymbols, getStockDetails, StockSymbol } from '@/lib/stock-api';
import { getGoldTypes, getGoldDetails, GoldType, isSilverGoldListItem } from '@/lib/gold-api';
import { getCurrencyTypes, getCurrencyDetails, CurrencyType } from '@/lib/currency-api';
import { getFundList, getFundPrice, Fund, FundPrice } from '@/lib/fund-api';
import { getSilverData, SilverType } from '@/lib/silver-api';
import { getCryptoList, getCryptoPrice, Crypto, CryptoPrice } from '@/lib/crypto-api';
import { sendValuationNotification, requestNotificationPermission, registerServiceWorker } from '@/lib/notifications';
import { useAssets, useCreateAsset, useUpdateAsset, useDeleteAsset, Asset } from '@asset-tracker/api-client';
import { useToast } from '@/lib/toast';
import { validateAssetForm, getValidationErrorMessage, AssetFormData } from '@/lib/validation';
import { FormSelect } from '@/components/ui/FormSelect';
import { FormNumberField } from '@/components/ui/FormNumberField';
import { FormDateField } from '@/components/ui/FormDateField';
import {
  downloadPortfolioExport,
  readPortfolioFile,
  mergePortfolioAssets,
  mergePortfolioAssetsKeepExisting,
  type PortfolioImportMode,
} from '@/lib/portfolio-transfer';

const GUEST_PRICE_REFRESH_DATE_KEY = 'portfolio_guest_price_refresh_date';
const GUEST_PRICE_REFRESH_COUNT_KEY = 'portfolio_guest_price_refresh_count';

const GROUP_ACCENT: Record<string, { bar: string; icon: string; row: string }> = {
  stock: {
    bar: 'border-l-blue-500 bg-blue-50/90 dark:bg-blue-950/40',
    icon: 'bg-blue-500/15 text-blue-700 dark:text-blue-300',
    row: 'border-l-blue-500/40',
  },
  gold: {
    bar: 'border-l-yellow-500 bg-yellow-50/90 dark:bg-yellow-950/35',
    icon: 'bg-yellow-500/20 text-yellow-700 dark:text-yellow-300',
    row: 'border-l-yellow-500/40',
  },
  currency: {
    bar: 'border-l-green-500 bg-green-50/90 dark:bg-green-950/35',
    icon: 'bg-green-500/15 text-green-700 dark:text-green-300',
    row: 'border-l-green-500/40',
  },
  cash: {
    bar: 'border-l-indigo-500 bg-indigo-50/90 dark:bg-indigo-950/35',
    icon: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300',
    row: 'border-l-indigo-500/40',
  },
  silver: {
    bar: 'border-l-slate-400 bg-slate-100/90 dark:bg-slate-800/60',
    icon: 'bg-slate-500/15 text-slate-700 dark:text-slate-200',
    row: 'border-l-slate-400/40',
  },
  fund: {
    bar: 'border-l-purple-500 bg-purple-50/90 dark:bg-purple-950/35',
    icon: 'bg-purple-500/15 text-purple-700 dark:text-purple-300',
    row: 'border-l-purple-500/40',
  },
  crypto: {
    bar: 'border-l-orange-500 bg-orange-50/90 dark:bg-orange-950/35',
    icon: 'bg-orange-500/15 text-orange-700 dark:text-orange-300',
    row: 'border-l-orange-500/40',
  },
};

const SPREAD_ASSET_TYPES = new Set(['gold', 'silver', 'currency']);

function isSpreadAsset(type: string): boolean {
  return SPREAD_ASSET_TYPES.has(type.toLowerCase());
}

function normalizeLabel(value: string): string {
  return value
    .trim()
    .toLocaleLowerCase('tr-TR')
    .replace(/\s+/g, ' ');
}

function spreadAssetSellValueInTRY(
  asset: Asset,
  exchangeRates: Map<string, number>,
): number {
  if (asset.currentValueInTRY > 0) {
    return asset.currentValueInTRY;
  }

  const currency = asset.currentCurrency || asset.purchaseCurrency || 'TRY';
  const price = asset.currentPrice > 0 ? asset.currentPrice : asset.purchasePrice;
  const value = asset.quantity * price;
  if (currency === 'TRY') {
    return value;
  }

  const rate = exchangeRates.get(`${currency}_TRY`);
  return rate ? value * rate : 0;
}

function spreadLiquidationFromBuyPrice(
  asset: Asset,
  exchangeRates: Map<string, number>,
): number | null {
  const buyPrice =
    asset.currentBuyPrice != null && asset.currentBuyPrice > 0
      ? asset.currentBuyPrice
      : null;
  if (buyPrice == null) {
    return null;
  }

  const currency = asset.currentCurrency || asset.purchaseCurrency || 'TRY';
  const liquidationValue = asset.quantity * buyPrice;
  if (currency === 'TRY') {
    return liquidationValue;
  }

  const rate = exchangeRates.get(`${currency}_TRY`);
  return rate ? liquidationValue * rate : null;
}

function liquidationValueInTRYForAsset(
  asset: Asset,
  exchangeRates: Map<string, number>,
): number {
  if (isSpreadAsset(asset.type)) {
    const fromBuyPrice = spreadLiquidationFromBuyPrice(asset, exchangeRates);
    if (fromBuyPrice != null && fromBuyPrice > 0) {
      return fromBuyPrice;
    }

    // Never trust stale stored liquidation for spread assets — fallback to sell value
    return spreadAssetSellValueInTRY(asset, exchangeRates);
  }

  // Stocks, funds, crypto, cash — no meaningful bid/ask spread in our quotes
  return spreadAssetSellValueInTRY(asset, exchangeRates);
}

function enrichAssetMarketQuotes(
  asset: Asset,
  exchangeRates: Map<string, number>,
): Asset {
  const liquidationValueInTRY = liquidationValueInTRYForAsset(asset, exchangeRates);

  if (isSpreadAsset(asset.type)) {
    const buyPrice =
      asset.currentBuyPrice != null && asset.currentBuyPrice > 0
        ? asset.currentBuyPrice
        : undefined;
    return {
      ...asset,
      currentBuyPrice: buyPrice,
      liquidationValueInTRY,
    };
  }

  return {
    ...asset,
    currentBuyPrice: asset.currentBuyPrice ?? asset.currentPrice,
    liquidationValueInTRY,
  };
}

function findGoldTypeMatch(asset: Asset, goldTypes: GoldType[]): GoldType | undefined {
  const symbol = asset.symbol.trim().toUpperCase();
  const name = normalizeLabel(asset.name || '');

  const byKod = goldTypes.find((item) => item.kod.trim().toUpperCase() === symbol);
  if (byKod) {
    return byKod;
  }

  if (name) {
    const byName = goldTypes.find((item) => {
      const labels = [item.widgetAciklama, item.mobilAciklama]
        .map((label) => normalizeLabel(label || ''))
        .filter(Boolean);
      return labels.some(
        (label) => label === name || label.includes(name) || name.includes(label),
      );
    });
    if (byName) {
      return byName;
    }
  }

  return undefined;
}

function findCurrencyTypeMatch(
  asset: Asset,
  currencyTypes: CurrencyType[],
): CurrencyType | undefined {
  const symbol = asset.symbol.trim().toUpperCase();
  const name = normalizeLabel(asset.name || '');

  const byKod = currencyTypes.find((item) => item.kod.trim().toUpperCase() === symbol);
  if (byKod) {
    return byKod;
  }

  if (name) {
    const byName = currencyTypes.find((item) => {
      const labels = [item.widgetAciklama, item.mobilAciklama, item.aciklama]
        .map((label) => normalizeLabel(label || ''))
        .filter(Boolean);
      return labels.some(
        (label) => label === name || label.includes(name) || name.includes(label),
      );
    });
    if (byName) {
      return byName;
    }
  }

  return undefined;
}

function applyDealerQuoteToAsset(
  asset: Asset,
  sellPrice: number,
  buyPrice: number,
): Asset {
  const sell = sellPrice > 0 ? sellPrice : asset.currentPrice;
  const buy = buyPrice > 0 ? buyPrice : sell;
  return {
    ...asset,
    currentPrice: sell,
    currentBuyPrice: buy,
    currentCurrency: asset.currentCurrency || 'TRY',
    currentValue: asset.quantity * sell,
    currentValueInTRY: asset.quantity * sell,
  };
}

async function backfillDealerBuyQuotes(
  assets: Asset[],
  exchangeRates: Map<string, number>,
): Promise<Asset[]> {
  const needsQuote = assets.filter(
    (asset) =>
      isSpreadAsset(asset.type) &&
      (!asset.currentBuyPrice || asset.currentBuyPrice <= 0) &&
      asset.currentPrice > 0,
  );

  let withQuotes = assets;

  if (needsQuote.length > 0) {
    try {
      const prices = await fetchMultiplePrices(
        needsQuote.map((asset) => ({ type: asset.type, symbol: asset.symbol })),
      );

      withQuotes = withQuotes.map((asset) => {
        if (!isSpreadAsset(asset.type) || (asset.currentBuyPrice && asset.currentBuyPrice > 0)) {
          return asset;
        }

        const key = `${asset.type.toUpperCase()}:${asset.symbol.toUpperCase()}`;
        const quote = prices.get(key);
        if (!quote || !(quote.buyValue > 0)) {
          return asset;
        }

        return applyDealerQuoteToAsset(asset, quote.value, quote.buyValue);
      });
    } catch (error) {
      console.error('Error backfilling dealer buy quotes (bulk):', error);
    }

    const stillNeedGold = withQuotes.filter(
      (asset) =>
        asset.type.toLowerCase() === 'gold' &&
        (!asset.currentBuyPrice || asset.currentBuyPrice <= 0),
    );

    if (stillNeedGold.length > 0) {
      try {
        const goldTypes = await getGoldTypes();
        withQuotes = withQuotes.map((asset) => {
          if (asset.type.toLowerCase() !== 'gold' || (asset.currentBuyPrice && asset.currentBuyPrice > 0)) {
            return asset;
          }

          const match = findGoldTypeMatch(asset, goldTypes);
          if (!match || !(match.alisNumeric > 0)) {
            return asset;
          }

          return applyDealerQuoteToAsset(
            asset,
            match.satisNumeric > 0 ? match.satisNumeric : asset.currentPrice,
            match.alisNumeric,
          );
        });

        const stillNeedGoldDetails = withQuotes.filter(
          (asset) =>
            asset.type.toLowerCase() === 'gold' &&
            (!asset.currentBuyPrice || asset.currentBuyPrice <= 0) &&
            asset.symbol.trim(),
        );
        const uniqueGoldSymbols = Array.from(
          new Set(stillNeedGoldDetails.map((asset) => asset.symbol.trim().toUpperCase())),
        );

        const goldDetailsBySymbol = new Map<string, GoldType>();
        await Promise.all(
          uniqueGoldSymbols.map(async (symbol) => {
            const details = await getGoldDetails(symbol);
            if (details) {
              goldDetailsBySymbol.set(symbol, details);
            }
          }),
        );

        if (goldDetailsBySymbol.size > 0) {
          withQuotes = withQuotes.map((asset) => {
            if (asset.type.toLowerCase() !== 'gold' || (asset.currentBuyPrice && asset.currentBuyPrice > 0)) {
              return asset;
            }

            const details = goldDetailsBySymbol.get(asset.symbol.trim().toUpperCase());
            if (!details || !(details.alisNumeric > 0)) {
              return asset;
            }

            return applyDealerQuoteToAsset(
              asset,
              details.satisNumeric > 0 ? details.satisNumeric : asset.currentPrice,
              details.alisNumeric,
            );
          });
        }
      } catch (error) {
        console.error('Error backfilling gold buy quotes:', error);
      }
    }

    const stillNeedCurrency = withQuotes.filter(
      (asset) =>
        asset.type.toLowerCase() === 'currency' &&
        (!asset.currentBuyPrice || asset.currentBuyPrice <= 0),
    );

    if (stillNeedCurrency.length > 0) {
      try {
        const currencyTypes = await getCurrencyTypes();
        withQuotes = withQuotes.map((asset) => {
          if (asset.type.toLowerCase() !== 'currency' || (asset.currentBuyPrice && asset.currentBuyPrice > 0)) {
            return asset;
          }

          const match = findCurrencyTypeMatch(asset, currencyTypes);
          if (!match || !(match.alisNumeric > 0)) {
            return asset;
          }

          return applyDealerQuoteToAsset(
            asset,
            match.satisNumeric > 0 ? match.satisNumeric : asset.currentPrice,
            match.alisNumeric,
          );
        });

        const stillNeedCurrencyDetails = withQuotes.filter(
          (asset) =>
            asset.type.toLowerCase() === 'currency' &&
            (!asset.currentBuyPrice || asset.currentBuyPrice <= 0) &&
            asset.symbol.trim(),
        );
        const uniqueCurrencySymbols = Array.from(
          new Set(stillNeedCurrencyDetails.map((asset) => asset.symbol.trim().toUpperCase())),
        );

        const currencyDetailsBySymbol = new Map<string, CurrencyType>();
        await Promise.all(
          uniqueCurrencySymbols.map(async (symbol) => {
            const details = await getCurrencyDetails(symbol);
            if (details) {
              currencyDetailsBySymbol.set(symbol, details);
            }
          }),
        );

        if (currencyDetailsBySymbol.size > 0) {
          withQuotes = withQuotes.map((asset) => {
            if (asset.type.toLowerCase() !== 'currency' || (asset.currentBuyPrice && asset.currentBuyPrice > 0)) {
              return asset;
            }

            const details = currencyDetailsBySymbol.get(asset.symbol.trim().toUpperCase());
            if (!details || !(details.alisNumeric > 0)) {
              return asset;
            }

            return applyDealerQuoteToAsset(
              asset,
              details.satisNumeric > 0 ? details.satisNumeric : asset.currentPrice,
              details.alisNumeric,
            );
          });
        }
      } catch (error) {
        console.error('Error backfilling currency buy quotes:', error);
      }
    }
  }

  return withQuotes.map((asset) => enrichAssetMarketQuotes(asset, exchangeRates));
}

function sumAssetLiquidationValueInTRY(
  assetList: Asset[],
  exchangeRates: Map<string, number>,
): number {
  return assetList.reduce(
    (sum, asset) => sum + liquidationValueInTRYForAsset(asset, exchangeRates),
    0,
  );
}

function sumUserCostBasisInTRY(
  assetList: Asset[],
  exchangeRates: Map<string, number>,
): number {
  return assetList.reduce((sum, asset) => {
    let purchaseValueInTRY = 0;
    if (asset.purchaseCurrency === 'TRY') {
      purchaseValueInTRY = asset.quantity * asset.purchasePrice;
    } else {
      const rateKey = `${asset.purchaseCurrency}_TRY`;
      const rate = exchangeRates.get(rateKey);
      if (rate) {
        purchaseValueInTRY = asset.quantity * asset.purchasePrice * rate;
      } else if (
        asset.gainInTRY !== undefined &&
        asset.gainInTRY !== 0 &&
        asset.currentValueInTRY
      ) {
        purchaseValueInTRY = asset.currentValueInTRY - asset.gainInTRY;
      } else if (
        asset.currentValueInTRY &&
        asset.gainPercent !== undefined &&
        asset.gainPercent !== 0
      ) {
        purchaseValueInTRY =
          asset.currentValueInTRY / (1 + asset.gainPercent / 100);
      } else {
        purchaseValueInTRY = asset.quantity * asset.purchasePrice;
      }
    }
    return sum + purchaseValueInTRY;
  }, 0);
}

export default function PortfolioPage() {
  const { t, language } = useI18n();
  const { theme } = useTheme();
  const { currency: selectedCurrency } = useCurrency();
  const { user, isPending, isApproved, isAdmin, profile, markPriceRefreshed, getIdToken, loading: authLoading } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  
  // API hooks
  const { data: assetsData, isLoading: loadingAssets, refetch: refetchAssets } = useAssets();
  const createAssetMutation = useCreateAsset();
  const updateAssetMutation = useUpdateAsset();
  const deleteAssetMutation = useDeleteAsset();
  
  const [assets, setAssets] = useState<Asset[]>([]);
  const [totalValue, setTotalValue] = useState(0);
  const [totalGain, setTotalGain] = useState(0);
  const [totalGainPercent, setTotalGainPercent] = useState(0);
  const [totalPurchaseValueAtCurrentBuyPrice, setTotalPurchaseValueAtCurrentBuyPrice] = useState(0);
  const [loading, setLoading] = useState(true);
  const [updatingPrices, setUpdatingPrices] = useState(false);
  const [syncingPortfolio, setSyncingPortfolio] = useState(false);
  const [showCloudPullModal, setShowCloudPullModal] = useState(false);
  const [pendingCloudAssets, setPendingCloudAssets] = useState<Asset[] | null>(null);
  const [pendingCloudNewCount, setPendingCloudNewCount] = useState(0);
  const [pullingCloudAssets, setPullingCloudAssets] = useState(false);
  const cloudPullCheckedRef = useRef<string | null>(null);

  useEffect(() => {
    cloudPullCheckedRef.current = null;
  }, [user?.uid]);
  const [guestPriceRefreshDate, setGuestPriceRefreshDate] = useState<string | null>(null);
  const [guestPriceRefreshCount, setGuestPriceRefreshCount] = useState(0);
  const isPendingOrGuest = !user || isPending;
  const dailyValuationLimit = dailyValuationLimitFor(profile?.role, {
    isAdmin,
    isPendingOrGuest,
  });
  const priceRefreshCountToday = (() => {
    if (isAdmin) return 0;
    if (user) {
      if (!isSameCalendarDay(profile?.lastPriceRefreshAt)) return 0;
      return profile?.priceRefreshCount ?? 1;
    }
    if (!isSameCalendarDay(guestPriceRefreshDate)) return 0;
    return guestPriceRefreshCount || 1;
  })();
  const priceRefreshUsedToday = priceRefreshCountToday >= dailyValuationLimit;
  const priceRefreshBlocked = priceRefreshUsedToday;
  const isLimitedUser = isPendingOrGuest;
  const maxAssetsAllowed = maxAssetsFor(profile?.role, {
    isAdmin,
    isPendingOrGuest,
    pendingMax: PENDING_MAX_ASSETS,
  });
  const atPendingAssetLimit = Number.isFinite(maxAssetsAllowed) && assets.length >= maxAssetsAllowed;
  const [priceUpdateError, setPriceUpdateError] = useState<string | null>(null);
  const [exchangeRates, setExchangeRates] = useState<Map<string, number>>(new Map());
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [assetToDelete, setAssetToDelete] = useState<Asset | null>(null);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'gainPercent' | 'currentValue' | 'type' | 'purchaseDate'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [groupByType, setGroupByType] = useState(false);
  const [groupByTypeReady, setGroupByTypeReady] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() => new Set());
  const [sortPrefsReady, setSortPrefsReady] = useState(false);
  const [pendingImportAssets, setPendingImportAssets] = useState<Asset[] | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showAssetsMenu, setShowAssetsMenu] = useState(false);
  const importFileInputRef = useRef<HTMLInputElement>(null);
  const assetsMenuRef = useRef<HTMLDivElement>(null);
  // Get today's date in YYYY-MM-DD format for initial state
  const getTodayDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const [formData, setFormData] = useState({
    type: 'stock',
    symbol: '',
    name: '',
    quantity: '',
    purchasePrice: '',
    purchaseCurrency: 'USD', // Default currency
    purchaseDate: getTodayDate(), // Auto-set to today's date
  });
  const [symbolSearchQuery, setSymbolSearchQuery] = useState('');
  const [symbolSuggestions, setSymbolSuggestions] = useState<StockSymbol[]>([]);
  const [showSymbolSuggestions, setShowSymbolSuggestions] = useState(false);
  const [loadingStockDetails, setLoadingStockDetails] = useState(false);
  const isSelectingSymbolRef = useRef(false);
  const [goldTypes, setGoldTypes] = useState<GoldType[]>([]);
  const [loadingGoldTypes, setLoadingGoldTypes] = useState(false);
  const [currencyTypes, setCurrencyTypes] = useState<CurrencyType[]>([]);
  const [loadingCurrencyTypes, setLoadingCurrencyTypes] = useState(false);
  const [fundList, setFundList] = useState<Fund[]>([]);
  const [loadingFundList, setLoadingFundList] = useState(false);
  const [fundListError, setFundListError] = useState<string | null>(null);
  const fundListLoadedRef = useRef(false);
  const [fundSearchQuery, setFundSearchQuery] = useState('');
  const [fundSuggestions, setFundSuggestions] = useState<Fund[]>([]);
  const [showFundSuggestions, setShowFundSuggestions] = useState(false);
  const [cryptoList, setCryptoList] = useState<Crypto[]>([]);
  const [loadingCryptoList, setLoadingCryptoList] = useState(false);
  const [cryptoListError, setCryptoListError] = useState<string | null>(null);
  const cryptoListLoadedRef = useRef(false);
  const [cryptoSearchQuery, setCryptoSearchQuery] = useState('');
  const [cryptoSuggestions, setCryptoSuggestions] = useState<Crypto[]>([]);
  const [showCryptoSuggestions, setShowCryptoSuggestions] = useState(false);
  const [silverData, setSilverData] = useState<SilverType | null>(null);
  const [loadingSilverData, setLoadingSilverData] = useState(false);
  const [silverDataError, setSilverDataError] = useState<string | null>(null);
  const silverDataLoadedRef = useRef(false);
  const notifyAfterPriceUpdateRef = useRef(false);
  const portfolioLoadGenRef = useRef(0);

  // Fetch exchange rates on mount and when currency changes
  useEffect(() => {
    const fetchRates = async () => {
      try {
        // Always fetch rates with TRY as base, then we can convert to any currency
        const rates = await getAllExchangeRates('TRY');
        setExchangeRates(rates);
        console.log('✅ Exchange rates loaded:', Array.from(rates.entries()));
      } catch (error) {
        console.error('Error fetching exchange rates:', error);
      }
    };
    fetchRates();
  }, [selectedCurrency]);

  // Restore guest daily price-refresh quota (calendar date, local timezone)
  useEffect(() => {
    try {
      const dateKey = localStorage.getItem(GUEST_PRICE_REFRESH_DATE_KEY);
      setGuestPriceRefreshDate(dateKey);
      const rawCount = localStorage.getItem(GUEST_PRICE_REFRESH_COUNT_KEY);
      const parsed = rawCount ? Number(rawCount) : 0;
      setGuestPriceRefreshCount(
        dateKey && isSameCalendarDay(dateKey) && Number.isFinite(parsed) && parsed > 0
          ? parsed
          : 0
      );
    } catch {
      // ignore
    }
  }, []);

  // Restore optional "group by type" preference (client-only)
  useEffect(() => {
    try {
      const stored = localStorage.getItem('portfolio_group_by_type');
      if (stored === '1' || stored === 'true') setGroupByType(true);
    } catch {
      // ignore
    } finally {
      setGroupByTypeReady(true);
    }
  }, []);

  useEffect(() => {
    if (!groupByTypeReady) return;
    try {
      localStorage.setItem('portfolio_group_by_type', groupByType ? '1' : '0');
    } catch {
      // ignore
    }
  }, [groupByType, groupByTypeReady]);

  useEffect(() => {
    if (!groupByType) {
      setExpandedGroups(new Set());
    }
  }, [groupByType]);

  const toggleGroup = useCallback((type: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  }, []);

  // Restore sort / filter criteria
  useEffect(() => {
    try {
      const storedBy = localStorage.getItem('portfolio_sort_by');
      const allowed = ['name', 'gainPercent', 'currentValue', 'type', 'purchaseDate'] as const;
      if (storedBy && (allowed as readonly string[]).includes(storedBy)) {
        setSortBy(storedBy as typeof allowed[number]);
      }
      const storedOrder = localStorage.getItem('portfolio_sort_order');
      if (storedOrder === 'asc' || storedOrder === 'desc') {
        setSortOrder(storedOrder);
      }
    } catch {
      // ignore
    } finally {
      setSortPrefsReady(true);
    }
  }, []);

  useEffect(() => {
    if (!sortPrefsReady) return;
    try {
      localStorage.setItem('portfolio_sort_by', sortBy);
      localStorage.setItem('portfolio_sort_order', sortOrder);
    } catch {
      // ignore
    }
  }, [sortBy, sortOrder, sortPrefsReady]);

  useEffect(() => {
    if (!showAssetsMenu) return;
    const onPointer = (e: MouseEvent) => {
      if (!assetsMenuRef.current?.contains(e.target as Node)) {
        setShowAssetsMenu(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowAssetsMenu(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [showAssetsMenu]);

  // Load assets from localStorage
  const loadAssetsFromStorage = (): Asset[] => {
    if (typeof window === 'undefined') {
      return [];
    }
    
    try {
      const stored = localStorage.getItem('portfolio_assets');
      if (stored) {
        const parsed = JSON.parse(stored);
        return Array.isArray(parsed) ? parsed : [];
      }
    } catch (error) {
      console.error('Error loading assets from localStorage:', error);
    }
    
    return [];
  };

  // Save assets to localStorage
  const saveAssetsToStorage = (assetsToSave: Asset[]) => {
    if (typeof window === 'undefined') {
      return;
    }
    
    try {
      localStorage.setItem('portfolio_assets', JSON.stringify(assetsToSave));
      console.log('✅ Assets saved to localStorage:', assetsToSave.length);
      
      // Dispatch custom event to notify dashboard of changes
      window.dispatchEvent(new Event('portfolio_assets_updated'));
    } catch (error) {
      console.error('Error saving assets to localStorage:', error);
    }
  };

  const convertToTRY = useCallback(async (amount: number, fromCurrency: string): Promise<number> => {
    if (fromCurrency === 'TRY') {
      return amount;
    }

    // Try to get rate from cache first
    const rateKey = `${fromCurrency}_TRY`;
    const cachedRate = exchangeRates.get(rateKey);
    if (cachedRate) {
      return amount * cachedRate;
    }

    // Fetch rate if not cached
    try {
      const rate = await getExchangeRate(fromCurrency, 'TRY');
      if (rate) {
        exchangeRates.set(rateKey, rate);
        setExchangeRates(new Map(exchangeRates));
        return amount * rate;
      }
    } catch (error) {
      console.error(`Error converting ${fromCurrency} to TRY:`, error);
    }

    return amount; // Fallback: return original amount if conversion fails
  }, [exchangeRates]);

  // Helper function to fix crypto assets (ensure USD currencies are set correctly)
  const fixCryptoAssets = useCallback(async (assets: Asset[]): Promise<Asset[]> => {
    const fixedAssets = await Promise.all(assets.map(async (asset) => {
      if (asset.type.toLowerCase() === 'crypto') {
        // For crypto, purchaseCurrency and currentCurrency should ALWAYS be USD
        // If purchasePrice is already in USD (correct value), just fix the currency
        // If purchasePrice is in TRY, convert it to USD
        
        const usdRate = exchangeRates.get('USD_TRY') || 1;
        let purchasePrice = asset.purchasePrice;
        const purchaseCurrency = asset.purchaseCurrency || 'USD';
        
        // Determine if price is likely in USD or TRY
        // If purchaseCurrency is TRY but price is high (likely USD), don't convert
        // If purchaseCurrency is TRY and price is low (likely TRY), convert to USD
        const isLikelyUSD = purchasePrice > 100 && usdRate > 1; // If price > 100, likely USD for crypto
        
        if (purchaseCurrency === 'TRY') {
          if (isLikelyUSD) {
            // Price is already in USD but marked as TRY - just fix the currency
            console.log(`🔧 Fixed crypto purchaseCurrency for ${asset.symbol}: TRY -> USD (price unchanged: ${purchasePrice}, was incorrectly marked as TRY)`);
          } else {
            // Price is actually in TRY, convert to USD
            purchasePrice = purchasePrice / usdRate;
            console.log(`🔧 Fixed crypto purchasePrice for ${asset.symbol}: converted from TRY (${asset.purchasePrice}) to USD (${purchasePrice})`);
          }
        } else if (purchaseCurrency !== 'USD') {
          // Currency is not USD, but price is already in USD (user said value is correct)
          // Just fix the currency without converting the price
          console.log(`🔧 Fixed crypto purchaseCurrency for ${asset.symbol}: ${purchaseCurrency} -> USD (price unchanged: ${purchasePrice})`);
        }
        
        // Fix currentPrice - if currency is TRY, convert from TRY to USD
        let currentPrice = asset.currentPrice;
        const currentCurrency = asset.currentCurrency || 'USD';
        if (currentCurrency === 'TRY' && usdRate > 1) {
          // Stored in TRY, convert to USD
          currentPrice = currentPrice / usdRate;
          console.log(`🔧 Fixed crypto currentPrice for ${asset.symbol}: converted from TRY (${asset.currentPrice}) to USD (${currentPrice})`);
        }
        
        // Recalculate values
        const currentValue = asset.quantity * currentPrice;
        const purchaseValue = asset.quantity * purchasePrice;
        const gain = currentValue - purchaseValue;
        const gainPercent = purchasePrice > 0 ? ((currentPrice - purchasePrice) / purchasePrice) * 100 : 0;
        
        // Recalculate TRY values
        const currentValueInTRY = await convertToTRY(currentValue, 'USD');
        const purchaseValueInTRY = await convertToTRY(purchaseValue, 'USD');
        const gainInTRY = currentValueInTRY - purchaseValueInTRY;
        
        console.log(`✅ Fixed crypto asset ${asset.symbol}:`, {
          purchasePrice: `${purchasePrice} USD (was ${asset.purchasePrice} ${purchaseCurrency})`,
          currentPrice: `${currentPrice} USD (was ${asset.currentPrice} ${currentCurrency})`,
          purchaseCurrency: `${purchaseCurrency} -> USD`,
          currentCurrency: `${currentCurrency} -> USD`,
        });
        
        return {
          ...asset,
          purchasePrice,
          purchaseCurrency: 'USD', // ALWAYS USD for crypto
          currentPrice,
          currentCurrency: 'USD', // ALWAYS USD for crypto
          currentValue,
          currentValueInTRY,
          gain,
          gainPercent,
          gainInTRY,
        };
      }
      return asset;
    }));
    
    return fixedAssets;
  }, [exchangeRates, convertToTRY]);

  // Helper function to calculate gain/loss for all assets
  const calculateAssetGains = useCallback(async (assets: Asset[]): Promise<Asset[]> => {
    const assetsWithGains = await Promise.all(assets.map(async (asset) => {
      // If currentPrice is not set or 0, use purchasePrice as currentPrice (no gain/loss yet)
      const currentPrice = asset.currentPrice > 0 ? asset.currentPrice : asset.purchasePrice;
      const currentCurrency = asset.currentCurrency || asset.purchaseCurrency;
      const purchaseCurrency = asset.purchaseCurrency || 'TRY';
      
      // Calculate current value
      const currentValue = asset.currentValue > 0 ? asset.currentValue : (asset.quantity * currentPrice);
      const purchaseValue = asset.quantity * asset.purchasePrice;
      const gain = currentValue - purchaseValue;
      const gainPercent = purchaseValue > 0 ? ((currentValue - purchaseValue) / purchaseValue) * 100 : 0;

      const hasPurchaseRate =
        purchaseCurrency === 'TRY' || exchangeRates.has(`${purchaseCurrency}_TRY`);
      const hasCurrentRate =
        !currentCurrency ||
        currentCurrency === 'TRY' ||
        exchangeRates.has(`${currentCurrency}_TRY`);

      // When FX rates are not ready yet, keep stored TRY figures to avoid
      // treating USD amounts as TRY (inflates gain — e.g. 243508 → 313498).
      if (
        (!hasPurchaseRate || !hasCurrentRate) &&
        typeof asset.currentValueInTRY === 'number' &&
        asset.currentValueInTRY > 0 &&
        typeof asset.gainInTRY === 'number'
      ) {
        return {
          ...asset,
          currentPrice,
          currentCurrency,
          currentValue,
          currentValueInTRY: asset.currentValueInTRY,
          gain,
          gainPercent,
          gainInTRY: asset.gainInTRY,
        };
      }

      const currentValueInTRY = asset.currentValueInTRY > 0 
        ? asset.currentValueInTRY 
        : await convertToTRY(currentValue, currentCurrency);
      const purchaseValueInTRY = purchaseCurrency === 'TRY' 
        ? purchaseValue 
        : await convertToTRY(purchaseValue, purchaseCurrency);
      const gainInTRY = currentValueInTRY - purchaseValueInTRY;

      return {
        ...asset,
        currentPrice,
        currentCurrency,
        currentValue,
        currentValueInTRY,
        gain,
        gainPercent,
        gainInTRY,
      };
    }));

    return assetsWithGains;
  }, [convertToTRY, exchangeRates]);

  // Load assets from localStorage (source of truth) with API as optional seed
  useEffect(() => {
    // If API is still loading, wait
    if (loadingAssets) {
      return;
    }

    const applyList = async (list: Asset[], source: string) => {
      const gen = ++portfolioLoadGenRef.current;
      const fixedAssets = await fixCryptoAssets(list);
      const assetsWithGains = await calculateAssetGains(fixedAssets);
      const quotedAssets = await backfillDealerBuyQuotes(
        assetsWithGains,
        exchangeRates,
      );
      if (gen !== portfolioLoadGenRef.current) {
        return;
      }
      setAssets(quotedAssets);
      calculateTotals(quotedAssets, false);
      calculateTotalPurchaseValueAtCurrentBuyPrice(quotedAssets);
      saveAssetsToStorage(quotedAssets);
      setLoading(false);
      console.log(`✅ Loaded ${quotedAssets.length} assets from ${source}`);
    };

    // Local-first: if portfolio_assets key exists (even as []), trust it
    if (typeof window !== 'undefined') {
      const raw = localStorage.getItem('portfolio_assets');
      if (raw !== null) {
        try {
          const stored = JSON.parse(raw);
          const list = Array.isArray(stored) ? stored : [];
          void applyList(list, 'localStorage');
          return;
        } catch (error) {
          console.error('Error parsing localStorage assets:', error);
        }
      }
    }

    // No local key yet — seed from API if available
    if (assetsData?.assets && assetsData.assets.length > 0) {
      void applyList(assetsData.assets, 'API').then(() => {
        saveAssetsToStorage(assetsData.assets);
      });
      return;
    }

    // Nothing anywhere — empty portfolio (never re-inject mock data)
    setAssets([]);
    calculateTotals([], false);
    setTotalPurchaseValueAtCurrentBuyPrice(0);
    setLoading(false);

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assetsData, loadingAssets, fixCryptoAssets, calculateAssetGains]);

  // Cloud has assets missing locally → offer merge pull (approved / admin)
  useEffect(() => {
    if (authLoading || loading || loadingAssets) return;
    if (!user?.uid || !isApproved) return;
    if (showCloudPullModal || pendingCloudAssets) return;
    if (cloudPullCheckedRef.current === user.uid) return;

    if (typeof window !== 'undefined') {
      if (sessionStorage.getItem(`portfolio_cloud_pull_declined_${user.uid}`) === '1') {
        cloudPullCheckedRef.current = user.uid;
        return;
      }
    }

    let cancelled = false;
    const localSnapshot = assets;

    (async () => {
      try {
        const token = await getIdToken();
        if (!token || cancelled) return;
        const res = await fetch('/api/portfolio/sync', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok || cancelled) return;
        const data = await res.json().catch(() => ({}));
        const cloudAssets = Array.isArray(data?.assets) ? (data.assets as Asset[]) : [];
        if (cancelled) return;

        const mapped = cloudAssets.map((a) => ({
          id: String(a.id),
          type: String(a.type || ''),
          symbol: String(a.symbol || ''),
          name: String(a.name || ''),
          quantity: Number(a.quantity) || 0,
          purchasePrice: Number(a.purchasePrice) || 0,
          purchaseCurrency: String(a.purchaseCurrency || 'TRY'),
          purchaseDate: String(a.purchaseDate || ''),
          currentPrice: Number(a.currentPrice) || 0,
          currentBuyPrice:
            a.currentBuyPrice != null ? Number(a.currentBuyPrice) : undefined,
          currentCurrency: String(a.currentCurrency || a.purchaseCurrency || 'TRY'),
          currentValue: Number(a.currentValue) || 0,
          currentValueInTRY: Number(a.currentValueInTRY) || 0,
          liquidationValueInTRY:
            a.liquidationValueInTRY != null
              ? Number(a.liquidationValueInTRY)
              : undefined,
          gain: Number(a.gain) || 0,
          gainPercent: Number(a.gainPercent) || 0,
          gainInTRY: Number(a.gainInTRY) || 0,
        }));

        const merged = mergePortfolioAssetsKeepExisting(localSnapshot, mapped);
        const newCount = merged.length - localSnapshot.length;
        cloudPullCheckedRef.current = user.uid;
        if (newCount <= 0) return;

        setPendingCloudAssets(mapped);
        setPendingCloudNewCount(newCount);
        setShowCloudPullModal(true);
      } catch (error) {
        console.warn('Cloud portfolio check failed:', error);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    authLoading,
    loading,
    loadingAssets,
    user?.uid,
    isApproved,
    assets,
    showCloudPullModal,
    pendingCloudAssets,
    getIdToken,
  ]);

  // Fix crypto assets when exchange rates are loaded
  useEffect(() => {
    if (assets.length > 0 && exchangeRates.size > 0) {
      const hasCrypto = assets.some(a => a.type.toLowerCase() === 'crypto');
      if (hasCrypto) {
        // Check if any crypto asset has wrong currency - always check and fix if needed
        const usdRate = exchangeRates.get('USD_TRY') || 1;
        const needsFix = assets.some(a => {
          if (a.type.toLowerCase() === 'crypto') {
            // Always fix if currency is TRY or if price seems too high (likely TRY)
            return a.purchaseCurrency === 'TRY' || a.currentCurrency === 'TRY' || 
                   (a.purchaseCurrency === 'USD' && a.purchasePrice > 1000 && usdRate > 1) ||
                   (a.currentCurrency === 'USD' && a.currentPrice > 1000 && usdRate > 1);
          }
          return false;
        });
        
        if (needsFix) {
          console.log('🔧 Exchange rates loaded, fixing crypto assets...');
          fixCryptoAssets(assets).then((fixedAssets) => {
            console.log('✅ Crypto assets fixed:', fixedAssets.filter(a => a.type.toLowerCase() === 'crypto').map(a => ({
              symbol: a.symbol,
              purchasePrice: a.purchasePrice,
              purchaseCurrency: a.purchaseCurrency,
              currentPrice: a.currentPrice,
              currentCurrency: a.currentCurrency,
            })));
            setAssets(fixedAssets);
            calculateTotals(fixedAssets, false);
            calculateTotalPurchaseValueAtCurrentBuyPrice(fixedAssets);
            saveAssetsToStorage(fixedAssets);
          });
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exchangeRates.size, fixCryptoAssets]);

  // Backfill dealer buy (alış) quotes for spread assets saved before buy fields existed
  useEffect(() => {
    if (assets.length === 0) {
      return;
    }

    const missingBuyQuotes = assets.filter(
      (asset) =>
        isSpreadAsset(asset.type) &&
        (!asset.currentBuyPrice || asset.currentBuyPrice <= 0) &&
        asset.currentPrice > 0,
    );
    if (missingBuyQuotes.length === 0) {
      // Still re-enrich so stale liquidation fields are cleared
      const enriched = assets.map((asset) => enrichAssetMarketQuotes(asset, exchangeRates));
      const buyTotal = sumAssetLiquidationValueInTRY(enriched, exchangeRates);
      const portfolioTotal = enriched.reduce((sum, a) => sum + (a.currentValueInTRY || 0), 0);
      if (Math.abs(buyTotal - portfolioTotal) < portfolioTotal * 0.15 || portfolioTotal === 0) {
        return;
      }
    }

    let cancelled = false;
    void backfillDealerBuyQuotes(assets, exchangeRates).then((quotedAssets) => {
      if (cancelled) {
        return;
      }
      setAssets(quotedAssets);
      calculateTotals(quotedAssets, false);
      calculateTotalPurchaseValueAtCurrentBuyPrice(quotedAssets);
      saveAssetsToStorage(quotedAssets);
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assets, exchangeRates.size]);

  // Convert from TRY to selected currency
  const convertFromTRY = useCallback((amountInTRY: number, toCurrency: string): number => {
    if (toCurrency === 'TRY') {
      return amountInTRY;
    }

    // Try to get rate from cache first
    const rateKey = `TRY_${toCurrency}`;
    const cachedRate = exchangeRates.get(rateKey);
    if (cachedRate) {
      return amountInTRY * cachedRate;
    }

    // Try inverse rate
    const inverseRateKey = `${toCurrency}_TRY`;
    const inverseRate = exchangeRates.get(inverseRateKey);
    if (inverseRate) {
      return amountInTRY / inverseRate;
    }

    // Fallback: return original amount if conversion fails
    return amountInTRY;
  }, [exchangeRates]);

  const updatePrices = useCallback(async (assetList: Asset[]) => {
    setUpdatingPrices(true);
    setPriceUpdateError(null);
    
    // Store previous gain/loss state before valuation
    const previousTotalGain = totalGain;
    const previousTotalGainPercent = totalGainPercent;
    const previousTotalValue = totalValue;
    
    // Minimum loading time: 2-3 seconds
    const minLoadingTime = 2000 + Math.random() * 1000; // 2000-3000ms
    const startTime = Date.now();
    
    try {
      // Filter out CASH, FUND, SILVER, and CRYPTO assets - they use separate APIs
      // CASH: already in TRY, no price change
      // FUND: uses separate fund API
      // SILVER: uses Altın Kaynak API (same endpoint as gold)
      // CRYPTO: uses separate crypto API
      // STOCK: uses BIST API via backend (handled by fetchMultiplePrices)
      const assetsNeedingPriceUpdate = assetList.filter(a => {
        const type = a.type.toLowerCase();
        return type !== 'cash' && type !== 'fund' && type !== 'silver' && type !== 'crypto';
      });
      
      // Handle FUND assets separately
      const fundAssets = assetList.filter(a => a.type.toLowerCase() === 'fund');
      let fundUpdatedCount = 0;
      
      // Handle SILVER assets separately (uses Altın Kaynak API)
      const silverAssets = assetList.filter(a => a.type.toLowerCase() === 'silver');
      let silverUpdatedCount = 0;
      
      // Handle CRYPTO assets separately
      const cryptoAssets = assetList.filter(a => a.type.toLowerCase() === 'crypto');
      let cryptoUpdatedCount = 0;
      
      if (silverAssets.length > 0) {
        console.log('Fetching prices for silver assets:', silverAssets.map(a => a.symbol));
        
        try {
          // One Altın Kaynak call for all silver holdings
          const silverData = await getSilverData();
          if (silverData && silverData.satisNumeric > 0) {
            for (const asset of silverAssets) {
              try {
                const sellPrice = silverData.satisNumeric;
                const buyPrice =
                  silverData.alisNumeric > 0 ? silverData.alisNumeric : sellPrice;
                const currentValue = asset.quantity * sellPrice;
                const purchaseValue = asset.quantity * asset.purchasePrice;
                const gain = currentValue - purchaseValue;
                const gainPercent = asset.purchasePrice > 0 
                  ? ((sellPrice - asset.purchasePrice) / asset.purchasePrice) * 100 
                  : 0;
                
                const currentValueInTRY = currentValue;
                const liquidationValueInTRY = asset.quantity * buyPrice;
                const gainInTRY = gain;
                
                const updatedAsset = {
                  ...asset,
                  currentPrice: sellPrice,
                  currentBuyPrice: buyPrice,
                  currentCurrency: 'TRY',
                  currentValue,
                  currentValueInTRY,
                  liquidationValueInTRY,
                  gain,
                  gainPercent,
                  gainInTRY,
                };
                
                try {
                  await updateAssetMutation.mutateAsync({
                    id: asset.id,
                    data: {
                      currentPrice: updatedAsset.currentPrice,
                      currentBuyPrice: updatedAsset.currentBuyPrice,
                      currentCurrency: updatedAsset.currentCurrency,
                      currentValue: updatedAsset.currentValue,
                      currentValueInTRY: updatedAsset.currentValueInTRY,
                      liquidationValueInTRY: updatedAsset.liquidationValueInTRY,
                      gain: updatedAsset.gain,
                      gainPercent: updatedAsset.gainPercent,
                      gainInTRY: updatedAsset.gainInTRY,
                    },
                  });
                } catch (error) {
                  console.error(`❌ Error updating silver asset ${asset.symbol} in API:`, error);
                }
                
                setAssets(prevAssets => {
                  const baseAssets = assetList.length >= prevAssets.length ? assetList : prevAssets;
                  const updatedAssets = baseAssets.map(a => 
                    a.id === asset.id ? updatedAsset : a
                  );
                  prevAssets.forEach(prevAsset => {
                    if (!updatedAssets.find(a => a.id === prevAsset.id)) {
                      updatedAssets.push(prevAsset);
                    }
                  });
                  calculateTotals(updatedAssets, false);
                  saveAssetsToStorage(updatedAssets);
                  return updatedAssets;
                });
                
                silverUpdatedCount++;
                console.log(`✅ Updated silver ${asset.symbol} price:`, silverData.satisNumeric);
              } catch (error) {
                console.error(`❌ Error applying silver price for ${asset.symbol}:`, error);
              }
            }
          }
        } catch (error) {
          console.error('❌ Error fetching silver price list:', error);
        }
      }
      
      if (fundAssets.length > 0) {
        console.log('Fetching prices for fund assets:', fundAssets.map(a => `${a.symbol} (${a.name})`));
        
        // Unique fund symbols → one API call each, then map onto all holdings
        const uniqueFundSymbols = Array.from(
          new Set(fundAssets.map((a) => a.symbol.toUpperCase()))
        );
        const fundPriceBySymbol = new Map<string, FundPrice>();

        for (const symbol of uniqueFundSymbols) {
          try {
            console.log(`📞 Fetching fund price for unique symbol: ${symbol}`);
            const priceData = await getFundPrice(symbol);
            if (priceData && priceData.son_fiyat) {
              fundPriceBySymbol.set(symbol, priceData);
              console.log(`✅ Got fund price for ${symbol}:`, priceData.son_fiyat);
            } else {
              console.warn(`⚠️ Fund price data invalid for ${symbol}:`, priceData);
            }
          } catch (error) {
            console.error(`❌ Error fetching fund price for ${symbol}:`, error);
          }
        }

        const fundPriceUpdates: Array<{ assetId: string; priceData: FundPrice }> = [];
        for (const asset of fundAssets) {
          const priceData = fundPriceBySymbol.get(asset.symbol.toUpperCase());
          if (priceData) {
            fundPriceUpdates.push({ assetId: asset.id, priceData });
            fundUpdatedCount++;
          }
        }
        
        // Update all fund assets in API and state
        if (fundPriceUpdates.length > 0) {
          // First, update all fund assets in API
          const fundUpdatePromises = fundPriceUpdates.map(async ({ assetId, priceData }) => {
            const asset = fundAssets.find(a => a.id === assetId);
            if (!asset) return;
            
            const currentValue = asset.quantity * priceData.son_fiyat;
            const purchaseValue = asset.quantity * asset.purchasePrice;
            const gain = currentValue - purchaseValue;
            const gainPercent = asset.purchasePrice > 0 
              ? ((priceData.son_fiyat - asset.purchasePrice) / asset.purchasePrice) * 100 
              : 0;
            
            // Funds are always in TRY
            const currentValueInTRY = currentValue;
            const gainInTRY = gain;
            const liquidationValueInTRY = currentValueInTRY;
            
            try {
              await updateAssetMutation.mutateAsync({
                id: assetId,
                data: {
                  currentPrice: priceData.son_fiyat,
                  currentBuyPrice: priceData.son_fiyat,
                  currentCurrency: 'TRY',
                  currentValue,
                  currentValueInTRY,
                  liquidationValueInTRY,
                  gain,
                  gainPercent,
                  gainInTRY,
                },
              });
            } catch (error) {
              console.error(`❌ Error updating fund asset ${asset.symbol} in API:`, error);
            }
          });
          
          await Promise.all(fundUpdatePromises);
          
          setAssets(prevAssets => {
            const updatedAssets = prevAssets.map(a => {
              const fundUpdate = fundPriceUpdates.find(u => u.assetId === a.id);
              if (fundUpdate && a.type.toLowerCase() === 'fund') {
                const priceData = fundUpdate.priceData;
                const currentValue = a.quantity * priceData.son_fiyat;
                const purchaseValue = a.quantity * a.purchasePrice;
                const gain = currentValue - purchaseValue;
                const gainPercent = a.purchasePrice > 0 
                  ? ((priceData.son_fiyat - a.purchasePrice) / a.purchasePrice) * 100 
                  : 0;
                
                // Funds are always in TRY
                const currentValueInTRY = currentValue;
                const purchaseValueInTRY = purchaseValue;
                const gainInTRY = gain;
                
                console.log(`🔄 Updating fund ${a.symbol} in state:`, {
                  oldPrice: a.currentPrice,
                  newPrice: priceData.son_fiyat,
                  oldValue: a.currentValue,
                  newValue: currentValue,
                });
                
                return {
                  ...a,
                  currentPrice: priceData.son_fiyat,
                  currentBuyPrice: priceData.son_fiyat,
                  currentCurrency: 'TRY',
                  currentValue,
                  currentValueInTRY,
                  liquidationValueInTRY: currentValueInTRY,
                  gain,
                  gainPercent,
                  gainInTRY,
                };
              }
              return a;
            });
            
            console.log(`✅ Updated ${fundPriceUpdates.length} fund assets in state`);
            calculateTotals(updatedAssets, false);
            saveAssetsToStorage(updatedAssets);
            return updatedAssets;
          });
        }
        
        if (fundUpdatedCount === 0 && fundAssets.length > 0) {
          console.warn(`⚠️ No fund prices were updated. Check API responses above.`);
        }
      }
      
      // Handle CRYPTO assets separately
      if (cryptoAssets.length > 0) {
        console.log('Fetching prices for crypto assets:', cryptoAssets.map(a => `${a.symbol} (${a.name})`));
        
        const uniqueCryptoSymbols = Array.from(
          new Set(cryptoAssets.map((a) => a.symbol.toUpperCase()))
        );
        const cryptoPriceBySymbol = new Map<string, CryptoPrice>();

        for (const symbol of uniqueCryptoSymbols) {
          try {
            console.log(`📞 Fetching crypto price for unique symbol: ${symbol}`);
            const priceData = await getCryptoPrice(symbol);
            if (priceData && priceData.last_price) {
              cryptoPriceBySymbol.set(symbol, priceData);
              console.log(`✅ Got crypto price for ${symbol}:`, priceData.last_price);
            } else {
              console.warn(`⚠️ Crypto price data invalid for ${symbol}:`, priceData);
            }
          } catch (error) {
            console.error(`❌ Error fetching crypto price for ${symbol}:`, error);
          }
        }

        const cryptoPriceUpdates: Array<{ assetId: string; priceData: CryptoPrice }> = [];
        for (const asset of cryptoAssets) {
          const priceData = cryptoPriceBySymbol.get(asset.symbol.toUpperCase());
          if (priceData) {
            cryptoPriceUpdates.push({ assetId: asset.id, priceData });
            cryptoUpdatedCount++;
          }
        }
        
        // Update all crypto assets in a single state update
        if (cryptoPriceUpdates.length > 0) {
          // Calculate TRY values for all crypto assets first (before state update)
          const cryptoUpdatesWithTRY = await Promise.all(cryptoPriceUpdates.map(async (cryptoUpdate) => {
            const asset = cryptoAssets.find(a => a.id === cryptoUpdate.assetId);
            if (!asset) return null;
            
            const priceData = cryptoUpdate.priceData;
            
            // For crypto, currencies should ALWAYS be USD
            const currentCurrency = 'USD';
            const purchaseCurrency = 'USD'; // ALWAYS USD for crypto
            
            // IMPORTANT: Preserve purchasePrice from asset - don't convert it
            // The purchasePrice should already be in USD (from form or fixCryptoAssets)
            // Only fix the currency, don't change the price value
            let purchasePrice = asset.purchasePrice;
            const usdRate = exchangeRates.get('USD_TRY') || 1;
            
            // Only convert if we're absolutely sure the price is in TRY
            // If purchasePrice is high (> 100), it's likely already in USD, just fix currency
            const isLikelyUSD = purchasePrice > 100 && usdRate > 1;
            
            if (asset.purchaseCurrency === 'TRY' && !isLikelyUSD && usdRate > 1) {
              // Price is actually in TRY, convert to USD
              purchasePrice = purchasePrice / usdRate;
              console.log(`🔧 Fixed crypto purchasePrice in updatePrices for ${asset.symbol}: converted from TRY (${asset.purchasePrice}) to USD (${purchasePrice})`);
            } else {
              // Price is likely already in USD, just preserve it
              console.log(`🔧 Preserving crypto purchasePrice in updatePrices for ${asset.symbol}: ${purchasePrice} USD (currency was: ${asset.purchaseCurrency})`);
            }
            
            // Current price is always in USD from API
            const currentPrice = priceData.last_price;
            const currentValue = asset.quantity * currentPrice;
            const purchaseValue = asset.quantity * purchasePrice;
            const gain = currentValue - purchaseValue;
            const gainPercent = purchasePrice > 0 
              ? ((currentPrice - purchasePrice) / purchasePrice) * 100 
              : 0;
            
            // Convert to TRY for display using convertToTRY function
            const currentValueInTRY = await convertToTRY(currentValue, currentCurrency);
            const purchaseValueInTRY = await convertToTRY(purchaseValue, purchaseCurrency);
            const gainInTRY = currentValueInTRY - purchaseValueInTRY;
            
            return {
              assetId: cryptoUpdate.assetId,
              priceData,
              currentValue,
              purchaseValue,
              purchasePrice,
              currentPrice,
              gain,
              gainPercent,
              currentCurrency,
              purchaseCurrency,
              currentValueInTRY,
              purchaseValueInTRY,
              gainInTRY,
            };
          }));
          
          // First, update all crypto assets in API
          const cryptoUpdatePromises = cryptoUpdatesWithTRY.map(async (cryptoUpdate) => {
            if (!cryptoUpdate) return;
            
            try {
              await updateAssetMutation.mutateAsync({
                id: cryptoUpdate.assetId,
                data: {
                  purchasePrice: cryptoUpdate.purchasePrice,
                  purchaseCurrency: 'USD', // ALWAYS USD for crypto
                  currentPrice: cryptoUpdate.currentPrice,
                  currentBuyPrice: cryptoUpdate.currentPrice,
                  currentCurrency: 'USD', // ALWAYS USD for crypto
                  currentValue: cryptoUpdate.currentValue,
                  currentValueInTRY: cryptoUpdate.currentValueInTRY,
                  liquidationValueInTRY: cryptoUpdate.currentValueInTRY,
                  gain: cryptoUpdate.gain,
                  gainPercent: cryptoUpdate.gainPercent,
                  gainInTRY: cryptoUpdate.gainInTRY,
                },
              });
            } catch (error) {
              console.error(`❌ Error updating crypto asset ${cryptoUpdate.assetId} in API:`, error);
            }
          });
          
          await Promise.all(cryptoUpdatePromises);
          
          setAssets(prevAssets => {
            const updatedAssets = prevAssets.map(a => {
              const cryptoUpdate = cryptoUpdatesWithTRY.find(u => u && u.assetId === a.id);
              if (cryptoUpdate && a.type.toLowerCase() === 'crypto') {
                console.log(`🔄 Updating crypto ${a.symbol} in state:`, {
                  oldPrice: a.currentPrice,
                  newPrice: cryptoUpdate.priceData.last_price,
                  oldValue: a.currentValue,
                  newValue: cryptoUpdate.currentValue,
                  currentValueInTRY: cryptoUpdate.currentValueInTRY,
                  gainInTRY: cryptoUpdate.gainInTRY,
                });
                
                return {
                  ...a,
                  purchasePrice: cryptoUpdate.purchasePrice,
                  purchaseCurrency: 'USD', // ALWAYS USD for crypto
                  currentPrice: cryptoUpdate.currentPrice,
                  currentBuyPrice: cryptoUpdate.currentPrice,
                  currentCurrency: 'USD', // ALWAYS USD for crypto
                  currentValue: cryptoUpdate.currentValue,
                  currentValueInTRY: cryptoUpdate.currentValueInTRY,
                  liquidationValueInTRY: cryptoUpdate.currentValueInTRY,
                  gain: cryptoUpdate.gain,
                  gainPercent: cryptoUpdate.gainPercent,
                  gainInTRY: cryptoUpdate.gainInTRY,
                };
              }
              return a;
            });
            
            console.log(`✅ Updated ${cryptoPriceUpdates.length} crypto assets in state`);
            calculateTotals(updatedAssets, false);
            saveAssetsToStorage(updatedAssets);
            return updatedAssets;
          });
        }
        
        if (cryptoUpdatedCount === 0 && cryptoAssets.length > 0) {
          console.warn(`⚠️ No crypto prices were updated. Check API responses above.`);
        }
      }
      
      if (assetsNeedingPriceUpdate.length === 0 && fundAssets.length === 0 && silverAssets.length === 0 && cryptoAssets.length === 0) {
        console.log('ℹ️ No assets need price updates (only CASH assets)');
        // Still wait for minimum loading time
        const elapsed = Date.now() - startTime;
        if (elapsed < minLoadingTime) {
          await new Promise(resolve => setTimeout(resolve, minLoadingTime - elapsed));
        }
        setUpdatingPrices(false);
        return;
      }
      
      let updatedCount = 0;
      let updatedAssetsFromList: Asset[] = [];
      
      if (assetsNeedingPriceUpdate.length > 0) {
        console.log('Fetching prices for assets:', assetsNeedingPriceUpdate.map(a => `${a.type}:${a.symbol}`));
        
        const prices = await fetchMultiplePrices(
          assetsNeedingPriceUpdate.map(a => ({ type: a.type, symbol: a.symbol }))
        );

        console.log('Received prices:', Array.from(prices.entries()));
        // Process only assets that need price updates (exclude fund and silver as they're already updated)
        updatedAssetsFromList = await Promise.all(assetList.map(async (asset) => {
          // CASH assets don't need price updates - just update TRY equivalents
          if (asset.type.toLowerCase() === 'cash') {
            const currentValueInTRY = await convertToTRY(asset.currentValue, asset.currentCurrency || asset.purchaseCurrency);
            const purchaseValueInTRY = await convertToTRY(asset.quantity * asset.purchasePrice, asset.purchaseCurrency);
            const gainInTRY = currentValueInTRY - purchaseValueInTRY;
            
            return enrichAssetMarketQuotes(
              {
                ...asset,
                currentValueInTRY,
                gainInTRY,
                liquidationValueInTRY: currentValueInTRY,
              },
              exchangeRates,
            );
          }
          
          // FUND, SILVER, and CRYPTO assets are handled separately above, preserve their updated state
          if (asset.type.toLowerCase() === 'fund' || asset.type.toLowerCase() === 'silver' || asset.type.toLowerCase() === 'crypto') {
            return asset; // Return current state (already updated above)
          }
          
          const key = `${asset.type.toUpperCase()}:${asset.symbol.toUpperCase()}`;
          const priceData = prices.get(key);
          
          // Only update if we got a new price from API
          if (priceData && priceData.value > 0) {
            updatedCount++;
            
            // Determine currency for current price
            const currentCurrency = priceData.currency || asset.currentCurrency || asset.purchaseCurrency;
            
            const sellPrice = priceData.value;
            const buyPrice = priceData.buyValue ?? sellPrice;
            const currentValue = asset.quantity * sellPrice;
            
            // Calculate gain in asset's currency (same as purchase currency)
            const purchaseValue = asset.quantity * asset.purchasePrice;
            const gain = currentValue - purchaseValue;
            const gainPercent = asset.purchasePrice > 0 
              ? ((sellPrice - asset.purchasePrice) / asset.purchasePrice) * 100 
              : 0;

            // Convert to TRY for display
            const currentValueInTRY = await convertToTRY(currentValue, currentCurrency);
            const purchaseValueInTRY = await convertToTRY(purchaseValue, asset.purchaseCurrency);
            const gainInTRY = currentValueInTRY - purchaseValueInTRY;
            const liquidationValueInTRY = await convertToTRY(
              asset.quantity * buyPrice,
              currentCurrency,
            );

            return {
              ...asset,
              currentPrice: sellPrice,
              currentBuyPrice: buyPrice,
              currentCurrency,
              currentValue,
              currentValueInTRY,
              liquidationValueInTRY,
              gain,
              gainPercent,
              gainInTRY,
            };
          }
          // Keep existing price if API didn't return one, but update TRY equivalents
          const currentValueInTRY = await convertToTRY(asset.currentValue, asset.currentCurrency || asset.purchaseCurrency);
          const purchaseValueInTRY = await convertToTRY(asset.quantity * asset.purchasePrice, asset.purchaseCurrency);
          const gainInTRY = currentValueInTRY - purchaseValueInTRY;
          
          return enrichAssetMarketQuotes(
            {
              ...asset,
              currentValueInTRY,
              gainInTRY,
            },
            exchangeRates,
          );
        }));
      }
      if (updatedCount > 0) {
        // Merge updated assets with existing assets
        // IMPORTANT: Filter out fund, silver, and crypto from updatedAssetsFromList as they're already updated above
        const nonFundSilverCryptoUpdates = updatedAssetsFromList.filter(
          a => a.type.toLowerCase() !== 'fund' && a.type.toLowerCase() !== 'silver' && a.type.toLowerCase() !== 'crypto'
        );
        
        // Create a map of updated assets by ID for quick lookup (excluding fund/silver/crypto)
        const updatedAssetsMap = new Map(nonFundSilverCryptoUpdates.map(a => [a.id, a]));
        
        // First, update all non-fund/silver/crypto assets in API
        const regularUpdatePromises = nonFundSilverCryptoUpdates.map(async (updatedAsset) => {
          try {
            await updateAssetMutation.mutateAsync({
              id: updatedAsset.id,
              data: {
                currentPrice: updatedAsset.currentPrice,
                currentBuyPrice: updatedAsset.currentBuyPrice,
                currentCurrency: updatedAsset.currentCurrency,
                currentValue: updatedAsset.currentValue,
                currentValueInTRY: updatedAsset.currentValueInTRY,
                liquidationValueInTRY: updatedAsset.liquidationValueInTRY,
                gain: updatedAsset.gain,
                gainPercent: updatedAsset.gainPercent,
                gainInTRY: updatedAsset.gainInTRY,
              },
            });
          } catch (error) {
            console.error(`❌ Error updating asset ${updatedAsset.symbol} in API:`, error);
          }
        });
        
        await Promise.all(regularUpdatePromises);
        
        // Merge, backfill alış quotes (gold types API), then persist
        setAssets((prevAssets) => {
          const baseAssets = assetList.length >= prevAssets.length ? assetList : prevAssets;

          const mergedAssets = baseAssets.map((asset) => {
            if (
              asset.type.toLowerCase() === 'fund' ||
              asset.type.toLowerCase() === 'silver' ||
              asset.type.toLowerCase() === 'crypto'
            ) {
              const prevAsset = prevAssets.find((a) => a.id === asset.id);
              if (
                prevAsset &&
                (prevAsset.currentPrice !== asset.currentPrice ||
                  prevAsset.currentValue !== asset.currentValue)
              ) {
                return enrichAssetMarketQuotes(prevAsset, exchangeRates);
              }
              return enrichAssetMarketQuotes(asset, exchangeRates);
            }

            const updatedAsset = updatedAssetsMap.get(asset.id);
            return enrichAssetMarketQuotes(updatedAsset || asset, exchangeRates);
          });

          nonFundSilverCryptoUpdates.forEach((updatedAsset) => {
            if (!mergedAssets.find((a) => a.id === updatedAsset.id)) {
              mergedAssets.push(enrichAssetMarketQuotes(updatedAsset, exchangeRates));
            }
          });

          prevAssets.forEach((prevAsset) => {
            if (!mergedAssets.find((a) => a.id === prevAsset.id)) {
              mergedAssets.push(enrichAssetMarketQuotes(prevAsset, exchangeRates));
            }
          });

          void backfillDealerBuyQuotes(mergedAssets, exchangeRates).then((quotedAssets) => {
            setAssets(quotedAssets);
            calculateTotals(quotedAssets, false);
            calculateTotalPurchaseValueAtCurrentBuyPrice(quotedAssets);
            saveAssetsToStorage(quotedAssets);
          });

          return mergedAssets;
        });
        
        console.log(`Updated ${updatedCount} asset prices`);
      }
      
      const totalUpdated = updatedCount + fundUpdatedCount + silverUpdatedCount + cryptoUpdatedCount;
      if (totalUpdated === 0 && assetsNeedingPriceUpdate.length === 0 && fundAssets.length === 0 && silverAssets.length === 0 && cryptoAssets.length === 0) {
        // Only CASH assets, no update needed
      } else if (totalUpdated === 0) {
        // Check if there are assets that need price updates
        const hasAssetsNeedingUpdate = assetsNeedingPriceUpdate.length > 0 || fundAssets.length > 0 || silverAssets.length > 0 || cryptoAssets.length > 0;
        if (hasAssetsNeedingUpdate) {
          setPriceUpdateError('No prices were updated. API may not be running or assets may not be supported.');
          console.warn('No prices updated from API');
        }
      } else {
        setPriceUpdateError(null); // Clear error on success
        console.log(`✅ Total updated: ${totalUpdated} assets (${updatedCount} regular including stocks, ${fundUpdatedCount} funds, ${silverUpdatedCount} silver, ${cryptoUpdatedCount} crypto)`);
        notifyAfterPriceUpdateRef.current = true;

        // Reconcile buy/sell quote fields after all per-type updates (fund/silver/crypto/bulk)
        setAssets((prevAssets) => {
          const enriched = prevAssets.map((asset) =>
            enrichAssetMarketQuotes(asset, exchangeRates),
          );
          void backfillDealerBuyQuotes(enriched, exchangeRates).then((quotedAssets) => {
            setAssets(quotedAssets);
            calculateTotals(quotedAssets, false);
            calculateTotalPurchaseValueAtCurrentBuyPrice(quotedAssets);
            saveAssetsToStorage(quotedAssets);
          });
          return enriched;
        });
      }
    } catch (error: any) {
      console.error('Error updating prices:', error);
      setPriceUpdateError(`Failed to update prices: ${error.message}`);
    } finally {
      // Ensure minimum loading time
      const elapsed = Date.now() - startTime;
      if (elapsed < minLoadingTime) {
        await new Promise(resolve => setTimeout(resolve, minLoadingTime - elapsed));
      }
      setUpdatingPrices(false);
    }
  }, [convertToTRY, selectedCurrency, exchangeRates, updateAssetMutation]);
  
  // Send notification only after an intentional Güncel Fiyat refresh (not on page load)
  useEffect(() => {
    if (updatingPrices || assets.length === 0 || !notifyAfterPriceUpdateRef.current) {
      return;
    }
    notifyAfterPriceUpdateRef.current = false;

    // Calculate totals for notification
    const total = assets.reduce((sum, asset) => sum + asset.currentValueInTRY, 0);
    const totalPurchase = assets.reduce((sum, asset) => {
      const purchaseValueInTRY = asset.purchaseCurrency === 'TRY' 
        ? asset.quantity * asset.purchasePrice
        : asset.currentValueInTRY - asset.gainInTRY;
      return sum + purchaseValueInTRY;
    }, 0);
    const gain = total - totalPurchase;
    const gainPercent = totalPurchase > 0 ? (gain / totalPurchase) * 100 : 0;
    
    setTimeout(async () => {
      try {
        const currencySymbol = selectedCurrency === 'TRY' ? 'TRY' : selectedCurrency === 'USD' ? 'USD' : 'EUR';
        let displayTotal = total;
        let displayGain = gain;
        
        if (selectedCurrency !== 'TRY') {
          const rateKey = `TRY_${selectedCurrency}`;
          const rate = exchangeRates.get(rateKey) || 1;
          displayTotal = total / rate;
          displayGain = gain / rate;
        }
        
        await sendValuationNotification(
          displayGain, 
          gainPercent, 
          displayTotal, 
          currencySymbol,
          0,
          0,
          0
        );
      } catch (error) {
        console.error('Error sending valuation notification:', error);
      }
    }, 1000);
  }, [assets, updatingPrices, selectedCurrency, exchangeRates]);

  const calculateTotals = useCallback((assetList: Asset[], showNotification: boolean = false) => {
    // Calculate totals in TRY
    // If currentValueInTRY is 0 or missing, calculate it from currentValue and currentCurrency
    const total = assetList.reduce((sum, asset) => {
      let valueInTRY = asset.currentValueInTRY;
      // If currentValueInTRY is 0 or missing, try to calculate it
      if (!valueInTRY || valueInTRY === 0) {
        if (asset.currentCurrency === 'TRY' || !asset.currentCurrency) {
          valueInTRY = asset.currentValue || asset.quantity * asset.currentPrice;
        } else {
          // Try to get exchange rate from cache
          const rateKey = `${asset.currentCurrency}_TRY`;
          const rate = exchangeRates.get(rateKey);
          if (rate) {
            valueInTRY = (asset.currentValue || asset.quantity * asset.currentPrice) * rate;
          } else {
            // Fallback: use currentValue if available
            valueInTRY = asset.currentValue || 0;
          }
        }
      }
      return sum + valueInTRY;
    }, 0);
    
    // User cost basis (original purchase prices) for P&L
    const totalPurchase = sumUserCostBasisInTRY(assetList, exchangeRates);
    
    const gain = total - totalPurchase;
    const gainPercent = totalPurchase > 0 ? (gain / totalPurchase) * 100 : 0;

    setTotalValue(total);
    setTotalGain(gain);
    setTotalGainPercent(gainPercent);

    // Send notification if requested (after valuation)
    if (showNotification) {
      // Use setTimeout to avoid blocking the UI
      setTimeout(async () => {
        try {
          // Convert to selected currency for notification
          const currencySymbol = selectedCurrency === 'TRY' ? 'TRY' : selectedCurrency === 'USD' ? 'USD' : 'EUR';
          let displayTotal = total;
          let displayGain = gain;
          
          if (selectedCurrency !== 'TRY') {
            const rateKey = `TRY_${selectedCurrency}`;
            const rate = exchangeRates.get(rateKey) || 1;
            displayTotal = total / rate;
            displayGain = gain / rate;
          }
          
          await sendValuationNotification(displayGain, gainPercent, displayTotal, currencySymbol);
        } catch (error) {
          console.error('Error sending valuation notification:', error);
        }
      }, 100);
    }
  }, [selectedCurrency, exchangeRates]);

  // Sum of current dealer buy (alış / bozdurma) quotes — below satış-based portfolio value
  const calculateTotalPurchaseValueAtCurrentBuyPrice = useCallback(
    (assetList: Asset[]) => {
      setTotalPurchaseValueAtCurrentBuyPrice(
        sumAssetLiquidationValueInTRY(assetList, exchangeRates),
      );
    },
    [exchangeRates],
  );

  // Calculate total purchase value at current buy prices when assets change
  useEffect(() => {
    if (assets.length > 0) {
      calculateTotalPurchaseValueAtCurrentBuyPrice(assets);
    } else {
      setTotalPurchaseValueAtCurrentBuyPrice(0);
    }
  }, [assets, calculateTotalPurchaseValueAtCurrentBuyPrice]);

  const applyLocalPortfolioSummary = useCallback(
    (assetList: Asset[]) => {
      calculateTotals(assetList, false);
      calculateTotalPurchaseValueAtCurrentBuyPrice(assetList);
    },
    [calculateTotals, calculateTotalPurchaseValueAtCurrentBuyPrice]
  );

  /** Build local valuation fields from qty/prices — no market price APIs. */
  const buildLocalValuation = useCallback(
    async (input: {
      quantity: number;
      purchasePrice: number;
      purchaseCurrency: string;
      currentPrice: number;
      currentCurrency: string;
    }) => {
      const { quantity, purchasePrice, purchaseCurrency, currentPrice, currentCurrency } = input;
      const currentValue = quantity * currentPrice;
      const purchaseValue = quantity * purchasePrice;
      const currentValueInTRY = await convertToTRY(currentValue, currentCurrency);
      const purchaseValueInTRY = await convertToTRY(purchaseValue, purchaseCurrency);
      const gainInTRY = currentValueInTRY - purchaseValueInTRY;
      const gain = currentValue - purchaseValue;
      const gainPercent = purchaseValue > 0 ? (gain / purchaseValue) * 100 : 0;
      return {
        currentPrice,
        currentCurrency,
        currentValue,
        currentValueInTRY,
        gain,
        gainPercent,
        gainInTRY,
      };
    },
    [convertToTRY]
  );

  const handleAddAsset = async () => {
    if (assets.length >= maxAssetsAllowed) {
      toast.show(t('auth.limitMaxAssets'), 'error');
      return;
    }

    const errors = validateAssetForm(formData);
    if (errors.length > 0) {
      const errorMap: Record<string, string> = {};
      errors.forEach(err => {
        errorMap[err.field] = err.message;
      });
      setFormErrors(errorMap);
      toast.show(t('portfolio.validationErrors') || 'Please fix the form errors', 'error');
      return;
    }

    setFormErrors({});
    const quantity = parseFloat(formData.quantity);
    const purchasePrice = parseFloat(formData.purchasePrice);
    const purchaseCurrency = formData.type === 'crypto' ? 'USD' : (formData.purchaseCurrency || 'TRY');
    // New asset: use purchase price as current until user clicks Güncel Fiyat
    const currentCurrency = formData.type === 'crypto' ? 'USD' : purchaseCurrency;

    try {
      const createdAsset = await createAssetMutation.mutateAsync({
        type: formData.type,
        symbol: formData.symbol.toUpperCase(),
        name: formData.name,
        quantity,
        purchasePrice,
        purchaseCurrency,
        purchaseDate: formData.purchaseDate,
      });

      const valuation = await buildLocalValuation({
        quantity,
        purchasePrice,
        purchaseCurrency,
        currentPrice: purchasePrice,
        currentCurrency,
      });

      const newAsset: Asset = {
        ...createdAsset,
        type: formData.type,
        symbol: formData.symbol.toUpperCase(),
        name: formData.name,
        quantity,
        purchasePrice,
        purchaseCurrency,
        purchaseDate: formData.purchaseDate,
        ...valuation,
      };

      const finalAssets = [...assets, newAsset];
      setAssets(finalAssets);
      applyLocalPortfolioSummary(finalAssets);
      saveAssetsToStorage(finalAssets);

      resetForm();
      setShowAddModal(false);
      toast.show(t('portfolio.assetAdded') || 'Asset added successfully', 'success');
    } catch (error: any) {
      console.error('Error adding asset:', error);
      toast.show(
        error.message || t('portfolio.errorAddingAsset') || 'Failed to add asset',
        'error'
      );
      setShowAddModal(false);
    }
  };

  const handleEditAsset = (asset: Asset) => {
    setEditingAsset(asset);
    setFormData({
      type: asset.type,
      symbol: asset.symbol,
      name: asset.name,
      quantity: asset.quantity.toString(),
      purchasePrice: asset.purchasePrice.toString(),
      purchaseCurrency: asset.type === 'crypto' ? 'USD' : asset.purchaseCurrency, // Always USD for crypto
      purchaseDate: asset.purchaseDate,
    });
    // Set fund search query if editing a fund
    if (asset.type === 'fund') {
      setFundSearchQuery(`${asset.symbol} - ${asset.name}`);
    } else {
      setFundSearchQuery('');
    }
    // Set crypto search query if editing a crypto
    if (asset.type === 'crypto') {
      setCryptoSearchQuery(`${asset.symbol} - ${asset.name}`);
    } else {
      setCryptoSearchQuery('');
    }
    setShowEditModal(true);
  };

  const handleUpdateAsset = async () => {
    if (!editingAsset) return;

    const errors = validateAssetForm(formData);
    if (errors.length > 0) {
      const errorMap: Record<string, string> = {};
      errors.forEach(err => {
        errorMap[err.field] = err.message;
      });
      setFormErrors(errorMap);
      toast.show(t('portfolio.validationErrors') || 'Please fix the form errors', 'error');
      return;
    }

    setFormErrors({});
    const quantity = parseFloat(formData.quantity);
    const purchasePrice = parseFloat(formData.purchasePrice);
    const purchaseCurrency =
      formData.type === 'crypto' ? 'USD' : formData.purchaseCurrency || editingAsset.purchaseCurrency;
    const symbolChanged = formData.symbol.toUpperCase() !== editingAsset.symbol.toUpperCase();
    const typeChanged = formData.type !== editingAsset.type;

    try {
      const updatedAsset = await updateAssetMutation.mutateAsync({
        id: editingAsset.id,
        data: {
          type: formData.type,
          symbol: formData.symbol.toUpperCase(),
          name: formData.name,
          quantity,
          purchasePrice,
          purchaseCurrency,
          purchaseDate: formData.purchaseDate,
        },
      });

      // Keep last known market price for this row when symbol/type unchanged — no live fetch
      const keepMarketPrice =
        !symbolChanged &&
        !typeChanged &&
        typeof editingAsset.currentPrice === 'number' &&
        editingAsset.currentPrice > 0;

      const currentPrice = keepMarketPrice ? editingAsset.currentPrice : purchasePrice;
      const currentCurrency = formData.type === 'crypto'
        ? 'USD'
        : keepMarketPrice
          ? editingAsset.currentCurrency || purchaseCurrency
          : purchaseCurrency;

      const valuation = await buildLocalValuation({
        quantity,
        purchasePrice,
        purchaseCurrency,
        currentPrice,
        currentCurrency,
      });

      const finalAsset: Asset = {
        ...updatedAsset,
        type: formData.type,
        symbol: formData.symbol.toUpperCase(),
        name: formData.name,
        quantity,
        purchasePrice,
        purchaseCurrency,
        purchaseDate: formData.purchaseDate,
        ...valuation,
      };

      const updatedAssets = assets.map((asset) =>
        asset.id === editingAsset.id ? finalAsset : asset
      );
      setAssets(updatedAssets);
      applyLocalPortfolioSummary(updatedAssets);
      saveAssetsToStorage(updatedAssets);

      toast.show(t('portfolio.assetUpdated') || 'Asset updated successfully', 'success');
      resetForm();
      setShowEditModal(false);
      setEditingAsset(null);
    } catch (error: any) {
      console.error('Error updating asset:', error);
      toast.show(
        error.message || t('portfolio.errorUpdatingAsset') || 'Failed to update asset',
        'error'
      );
    }
  };

  const handleDeleteAsset = (asset: Asset) => {
    setAssetToDelete(asset);
    setShowDeleteModal(true);
  };

  const confirmDeleteAsset = async () => {
    if (!assetToDelete) return;

    const deletingId = assetToDelete.id;

    try {
      await deleteAssetMutation.mutateAsync(deletingId);

      // Always derive from latest state so the final item can clear to []
      setAssets((prev) => {
        const updatedAssets = prev.filter((asset) => asset.id !== deletingId);
        applyLocalPortfolioSummary(updatedAssets);
        saveAssetsToStorage(updatedAssets);
        return updatedAssets;
      });

      toast.show(t('portfolio.assetDeleted') || 'Asset deleted successfully', 'success');

      setShowDeleteModal(false);
      setAssetToDelete(null);
    } catch (error: any) {
      console.error('Error deleting asset:', error);
      toast.show(
        error.message || t('portfolio.errorDeletingAsset') || 'Failed to delete asset',
        'error'
      );
    }
  };

  const handleExportAssets = () => {
    try {
      downloadPortfolioExport(assets);
      toast.show(t('portfolio.exportSuccess'), 'success');
    } catch (error) {
      console.error('Export failed:', error);
      toast.show(t('portfolio.importError'), 'error');
    }
  };

  const syncPortfolioToDatabase = async () => {
    if (!isApproved || syncingPortfolio) return;
    setSyncingPortfolio(true);
    try {
      const token = await getIdToken();
      if (!token) {
        toast.show(t('portfolio.syncError'), 'error');
        return;
      }
      const res = await fetch('/api/portfolio/sync', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ assets }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof data?.error === 'string' ? data.error : 'sync failed');
      }
      toast.show(t('portfolio.syncSuccess'), 'success');
    } catch (error) {
      console.error('Portfolio sync failed:', error);
      toast.show(t('portfolio.syncError'), 'error');
    } finally {
      setSyncingPortfolio(false);
    }
  };

  const declineCloudPull = () => {
    if (user?.uid && typeof window !== 'undefined') {
      sessionStorage.setItem(`portfolio_cloud_pull_declined_${user.uid}`, '1');
    }
    setShowCloudPullModal(false);
    setPendingCloudAssets(null);
    setPendingCloudNewCount(0);
  };

  const acceptCloudPull = async () => {
    if (!pendingCloudAssets?.length || pullingCloudAssets) return;
    setPullingCloudAssets(true);
    try {
      const merged = mergePortfolioAssetsKeepExisting(assets, pendingCloudAssets);
      const withGains = await calculateAssetGains(await fixCryptoAssets(merged));
      const quotedAssets = await backfillDealerBuyQuotes(withGains, exchangeRates);
      setAssets(quotedAssets);
      calculateTotals(quotedAssets, false);
      calculateTotalPurchaseValueAtCurrentBuyPrice(quotedAssets);
      saveAssetsToStorage(quotedAssets);
      queryClient.setQueryData(['assets'], { assets: quotedAssets });
      setShowCloudPullModal(false);
      setPendingCloudAssets(null);
      setPendingCloudNewCount(0);
      toast.show(t('portfolio.cloudPullSuccess'), 'success');
    } catch (error) {
      console.error('Cloud pull apply failed:', error);
      toast.show(t('portfolio.cloudPullError'), 'error');
    } finally {
      setPullingCloudAssets(false);
    }
  };

  const handleImportFileSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Allow re-selecting the same file later
    event.target.value = '';
    if (!file) return;

    try {
      const imported = await readPortfolioFile(file);
      setPendingImportAssets(imported);
      setShowImportModal(true);
    } catch (error: any) {
      console.error('Import parse failed:', error);
      const code = error?.message;
      toast.show(
        code === 'EMPTY_ASSETS' ? t('portfolio.importEmpty') : t('portfolio.importError'),
        'error'
      );
    }
  };

  const applyImportedAssets = async (mode: PortfolioImportMode) => {
    if (!pendingImportAssets) return;

    let nextAssets =
      mode === 'replace'
        ? pendingImportAssets
        : mergePortfolioAssets(assets, pendingImportAssets);

    if (nextAssets.length > maxAssetsAllowed) {
      toast.show(t('auth.limitMaxAssets'), 'error');
      return;
    }

    const withGains = await calculateAssetGains(await fixCryptoAssets(nextAssets));
    const quotedAssets = await backfillDealerBuyQuotes(withGains, exchangeRates);
    setAssets(quotedAssets);
    calculateTotals(quotedAssets, false);
    calculateTotalPurchaseValueAtCurrentBuyPrice(quotedAssets);
    saveAssetsToStorage(quotedAssets);
    queryClient.setQueryData(['assets'], { assets: quotedAssets });

    setShowImportModal(false);
    setPendingImportAssets(null);
    toast.show(
      t('portfolio.importSuccess').replace('{count}', String(quotedAssets.length)),
      'success'
    );
  };

  const handleRefreshPrices = async () => {
    if (priceRefreshUsedToday) {
      toast.show(t('auth.limitPriceRefresh'), 'error');
      return;
    }
    await updatePrices(assets);
    if (user && !isAdmin) {
      try {
        await markPriceRefreshed();
      } catch (error) {
        console.warn('Failed to persist price refresh quota:', error);
      }
    } else if (!user) {
      const todayKey = localCalendarDateKey();
      const nextCount = isSameCalendarDay(guestPriceRefreshDate)
        ? guestPriceRefreshCount + 1
        : 1;
      try {
        localStorage.setItem(GUEST_PRICE_REFRESH_DATE_KEY, todayKey);
        localStorage.setItem(GUEST_PRICE_REFRESH_COUNT_KEY, String(nextCount));
      } catch {
        // ignore
      }
      setGuestPriceRefreshDate(todayKey);
      setGuestPriceRefreshCount(nextCount);
    }
  };

  const getDefaultsForAssetType = (type: string) => {
    if (type === 'silver') {
      return { symbol: 'AG', name: 'Gümüş' };
    }
    return { symbol: '', name: '' };
  };

  const getPurchaseCurrencyForType = (type: string) => {
    if (type === 'stock' || type === 'currency' || type === 'crypto') return 'USD';
    return 'TRY';
  };

  const handleAssetTypeChange = (newType: string) => {
    const { symbol, name } = getDefaultsForAssetType(newType);
    setFormData((prev) => ({
      ...prev,
      type: newType,
      symbol,
      name,
      quantity: '',
      purchasePrice: '',
      purchaseCurrency: getPurchaseCurrencyForType(newType),
    }));
    setFormErrors({});
    setSymbolSearchQuery('');
    setSymbolSuggestions([]);
    setShowSymbolSuggestions(false);
    setFundSearchQuery('');
    setFundSuggestions([]);
    setShowFundSuggestions(false);
    setCryptoSearchQuery('');
    setCryptoSuggestions([]);
    setShowCryptoSuggestions(false);
  };

  const assetTypeOptions = useMemo(
    () => [
      { value: 'stock', label: t('assetType.stock') },
      { value: 'gold', label: t('assetType.gold') },
      { value: 'silver', label: t('assetType.silver') },
      { value: 'currency', label: t('assetType.currency') },
      { value: 'cash', label: t('assetType.cash') },
      { value: 'fund', label: t('assetType.fund') },
      { value: 'crypto', label: t('assetType.crypto') },
    ],
    [t]
  );

  const currencyOptions = useMemo(
    () => [
      { value: 'TRY', label: 'TRY' },
      { value: 'USD', label: 'USD' },
      { value: 'EUR', label: 'EUR' },
      { value: 'GBP', label: 'GBP' },
      { value: 'JPY', label: 'JPY' },
      { value: 'CHF', label: 'CHF' },
    ],
    []
  );

  const cashOptions = useMemo(
    () => [
      { value: 'USD', label: 'USD - US Dollar' },
      { value: 'EUR', label: 'EUR - Euro' },
      { value: 'TRY', label: 'TRY - Turkish Lira' },
    ],
    []
  );

  const handleGoldSymbolChange = async (kod: string) => {
    console.log('🎯 Gold type selected:', kod);
    setFormData((prev) => ({ ...prev, symbol: kod }));
    if (!kod) return;
    try {
      const details = await getGoldDetails(kod);
      if (details) {
        setFormData((prev) => ({
          ...prev,
          symbol: details.kod,
          name: details.mobilAciklama,
          purchasePrice: details.satisNumeric.toFixed(4),
          purchaseCurrency: 'TRY',
        }));
      }
    } catch (error) {
      console.error('❌ Error fetching gold details:', error);
    }
  };

  const handleCurrencySymbolChange = async (kod: string) => {
    console.log('🎯 Currency type selected:', kod);
    setFormData((prev) => ({ ...prev, symbol: kod }));
    if (!kod) return;
    try {
      const details = await getCurrencyDetails(kod);
      if (details) {
        setFormData((prev) => ({
          ...prev,
          symbol: details.kod,
          name: details.aciklama,
          purchasePrice: details.satisNumeric.toFixed(4),
          purchaseCurrency: 'TRY',
        }));
      }
    } catch (error) {
      console.error('❌ Error fetching currency details:', error);
    }
  };

  const handleCashSymbolChange = async (kod: string) => {
    console.log('🎯 Cash currency selected:', kod);
    setFormData((prev) => ({
      ...prev,
      symbol: kod,
      name: kod === 'USD' ? 'US Dollar' : kod === 'EUR' ? 'Euro' : 'Turkish Lira',
      purchaseCurrency: 'TRY',
    }));
    if (kod === 'TRY') {
      setFormData((prev) => ({
        ...prev,
        symbol: 'TRY',
        name: 'Turkish Lira',
        purchasePrice: '1.0000',
        purchaseCurrency: 'TRY',
      }));
      return;
    }
    if (!kod) return;
    try {
      const details = await getCurrencyDetails(kod);
      if (details) {
        setFormData((prev) => ({
          ...prev,
          symbol: details.kod,
          name: details.aciklama,
          purchasePrice: details.satisNumeric.toFixed(4),
          purchaseCurrency: 'TRY',
        }));
      }
    } catch (error) {
      console.error('❌ Error fetching cash currency details:', error);
    }
  };

  const handleQuantityChange = (value: string) => {
    let next = value;
    // Browser spinner with tiny steps can emit scientific notation (e.g. 1e-8)
    if (next && /e/i.test(next)) {
      const num = Number(next);
      if (!Number.isNaN(num)) {
        next = num.toLocaleString('en-US', {
          useGrouping: false,
          maximumFractionDigits: 8,
        });
      }
    }
    setFormData((prev) => ({ ...prev, quantity: next }));
  };

  const resetForm = () => {
    // Get today's date in YYYY-MM-DD format
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const todayStr = `${year}-${month}-${day}`;
    
    setFormData({
      type: 'stock',
      symbol: '',
      name: '',
      quantity: '',
      purchasePrice: '',
      purchaseCurrency: 'USD',
      purchaseDate: todayStr, // Auto-set to today's date
    });
    setSymbolSearchQuery('');
    setSymbolSuggestions([]);
    setShowSymbolSuggestions(false);
    // Reset fund list loading ref when form is reset
    fundListLoadedRef.current = false;
    // Reset crypto list loading ref when form is reset
    cryptoListLoadedRef.current = false;
    setCryptoSearchQuery('');
    setCryptoSuggestions([]);
    setShowCryptoSuggestions(false);
  };

  // Symbol search handler with debounce
  useEffect(() => {
    if (formData.type !== 'stock') {
      setSymbolSuggestions([]);
      setShowSymbolSuggestions(false);
      return;
    }

    if (!symbolSearchQuery || symbolSearchQuery.length < 1) {
      setSymbolSuggestions([]);
      setShowSymbolSuggestions(false);
      return;
    }

    console.log('Searching for symbols:', symbolSearchQuery);

    const timeoutId = setTimeout(async () => {
      // Don't search if we're in the middle of selecting a symbol
      if (isSelectingSymbolRef.current) {
        return;
      }
      
      try {
        console.log('Calling searchStockSymbols with:', symbolSearchQuery);
        const results = await searchStockSymbols(symbolSearchQuery);
        console.log('Search results:', results);
        setSymbolSuggestions(results);
        // Only show suggestions if we're not selecting and there are results
        if (results.length > 0 && !isSelectingSymbolRef.current) {
          setShowSymbolSuggestions(true);
        }
      } catch (error) {
        console.error('Error searching symbols:', error);
        setSymbolSuggestions([]);
        setShowSymbolSuggestions(false);
      }
    }, 500); // Debounce 500ms

    return () => clearTimeout(timeoutId);
  }, [symbolSearchQuery, formData.type]);

  // Fetch gold types when GOLD is selected
  useEffect(() => {
    if (formData.type === 'gold' && goldTypes.length === 0 && !loadingGoldTypes) {
      setLoadingGoldTypes(true);
      getGoldTypes()
        .then((types) => {
          console.log('✅ Gold types loaded:', types);
          setGoldTypes(types);
        })
        .catch((error) => {
          console.error('❌ Error loading gold types:', error);
        })
        .finally(() => {
          setLoadingGoldTypes(false);
        });
    }
  }, [formData.type, goldTypes.length, loadingGoldTypes]);

  // Fetch currency types when CURRENCY is selected
  useEffect(() => {
    if (formData.type === 'currency' && currencyTypes.length === 0 && !loadingCurrencyTypes) {
      setLoadingCurrencyTypes(true);
      getCurrencyTypes()
        .then((types) => {
          console.log('✅ Currency types loaded:', types);
          setCurrencyTypes(types);
        })
        .catch((error) => {
          console.error('❌ Error loading currency types:', error);
        })
        .finally(() => {
          setLoadingCurrencyTypes(false);
        });
    }
  }, [formData.type, currencyTypes.length, loadingCurrencyTypes]);

  // Fetch fund list when FUND is selected
  useEffect(() => {
    if (formData.type === 'fund' && !fundListLoadedRef.current) {
      setLoadingFundList(true);
      setFundListError(null); // Clear previous errors
      fundListLoadedRef.current = true; // Mark as loading to prevent duplicate calls
      getFundList()
        .then((funds) => {
          console.log('✅ Fund list loaded:', funds.length, 'funds');
          if (funds.length === 0) {
            setFundListError(t('portfolio.fundListEmpty'));
          }
          setFundList(funds);
          setLoadingFundList(false);
        })
        .catch((error: any) => {
          console.error('❌ Error loading fund list:', error);
          const errorMessage = error.message || 'Fon listesi yüklenirken bir hata oluştu.';
          setFundListError(errorMessage);
          fundListLoadedRef.current = false; // Reset on error to allow retry
          setLoadingFundList(false);
        });
    } else if (formData.type !== 'fund') {
      // Reset ref when switching away from fund type
      fundListLoadedRef.current = false;
      setFundListError(null);
    }
  }, [formData.type]); // Only depend on formData.type to prevent re-renders

  // Filter fund suggestions based on search query
  useEffect(() => {
    if (formData.type === 'fund' && fundList.length > 0) {
      if (!fundSearchQuery || fundSearchQuery.length < 1) {
        setFundSuggestions([]);
        setShowFundSuggestions(false);
        return;
      }

      const query = fundSearchQuery.toLowerCase().trim();
      const filtered = fundList.filter(fund => 
        fund.fon_kodu.toLowerCase().includes(query) || 
        fund.fon_adi.toLowerCase().includes(query)
      );
      
      setFundSuggestions(filtered.slice(0, 10)); // Limit to 10 suggestions
      setShowFundSuggestions(filtered.length > 0);
    } else {
      setFundSuggestions([]);
      setShowFundSuggestions(false);
    }
  }, [fundSearchQuery, fundList, formData.type]);

  // Fetch crypto list when CRYPTO is selected
  useEffect(() => {
    if (formData.type === 'crypto' && !cryptoListLoadedRef.current) {
      setLoadingCryptoList(true);
      setCryptoListError(null); // Clear previous errors
      cryptoListLoadedRef.current = true; // Mark as loading to prevent duplicate calls
      // Set purchase currency to USD when crypto type is selected
      setFormData((prev) => ({
        ...prev,
        purchaseCurrency: 'USD',
      }));
      getCryptoList()
        .then((cryptos) => {
          console.log('✅ Crypto list loaded:', cryptos.length, 'cryptos');
          if (cryptos.length === 0) {
            setCryptoListError(t('portfolio.cryptoListEmpty'));
          }
          setCryptoList(cryptos);
          setLoadingCryptoList(false);
        })
        .catch((error: any) => {
          console.error('❌ Error loading crypto list:', error);
          const errorMessage = error.message || 'Kripto listesi yüklenirken bir hata oluştu.';
          setCryptoListError(errorMessage);
          cryptoListLoadedRef.current = false; // Reset on error to allow retry
          setLoadingCryptoList(false);
        });
    } else if (formData.type !== 'crypto') {
      // Reset ref when switching away from crypto type
      cryptoListLoadedRef.current = false;
      setCryptoListError(null);
    }
  }, [formData.type, t]); // Only depend on formData.type to prevent re-renders

  // Filter crypto suggestions based on search query
  useEffect(() => {
    if (formData.type === 'crypto' && cryptoList.length > 0) {
      if (!cryptoSearchQuery || cryptoSearchQuery.length < 1) {
        setCryptoSuggestions([]);
        setShowCryptoSuggestions(false);
        return;
      }

      const query = cryptoSearchQuery.toLowerCase().trim();
      const filtered = cryptoList.filter(crypto => 
        crypto.symbol.toLowerCase().includes(query) || 
        crypto.name.toLowerCase().includes(query)
      );
      
      setCryptoSuggestions(filtered.slice(0, 10)); // Limit to 10 suggestions
      setShowCryptoSuggestions(filtered.length > 0);
    } else {
      setCryptoSuggestions([]);
      setShowCryptoSuggestions(false);
    }
  }, [cryptoSearchQuery, cryptoList, formData.type]);

  // Fetch silver data when silver type is selected
  useEffect(() => {
    if (formData.type === 'silver' && !silverDataLoadedRef.current) {
      setLoadingSilverData(true);
      setSilverDataError(null);
      silverDataLoadedRef.current = true;
      getSilverData()
        .then((data) => {
          if (data) {
            console.log('✅ Silver data loaded:', data);
            setSilverData(data);
            setFormData((prev) => {
              if (prev.type !== 'silver') return prev;
              return {
                ...prev,
                symbol: data.kod || 'AG',
                name: data.mobilAciklama || data.widgetAciklama || 'Gümüş',
                purchasePrice: data.satisNumeric.toFixed(4),
                purchaseCurrency: 'TRY',
              };
            });
          } else {
            setSilverDataError(t('portfolio.silverDataNotFound'));
          }
          setLoadingSilverData(false);
        })
        .catch((error: any) => {
          console.error('❌ Error loading silver data:', error);
          const errorMessage = error.message || 'Gümüş verisi yüklenirken bir hata oluştu.';
          setSilverDataError(errorMessage);
          silverDataLoadedRef.current = false; // Reset on error to allow retry
          setLoadingSilverData(false);
        });
    } else if (formData.type !== 'silver') {
      // Reset ref when switching away from silver type
      silverDataLoadedRef.current = false;
      setSilverDataError(null);
    }
  }, [formData.type]);

  // Handle symbol selection
  const handleSymbolSelect = async (symbol: StockSymbol) => {
    console.log('🎯 Symbol selected:', symbol);
    const selectedSymbol = symbol.symbol;
    
    // Mark that we're selecting to prevent useEffect from reopening dropdown
    isSelectingSymbolRef.current = true;
    
    // Immediately close suggestions
    setShowSymbolSuggestions(false);
    
    // Immediately update symbol and name from suggestion
    setFormData((prev) => ({
      ...prev,
      symbol: selectedSymbol,
      name: symbol.name || selectedSymbol,
      purchaseCurrency: symbol.currency || 'TRY',
    }));
    
    // Update search query to match
    setSymbolSearchQuery(selectedSymbol);
    
    setLoadingStockDetails(true);

    try {
      console.log('📞 Fetching stock details for:', symbol.symbol);
      console.log('📞 getStockDetails function exists:', typeof getStockDetails);
      const details = await getStockDetails(symbol.symbol);
      console.log('✅ Stock details received:', details);
      console.log('✅ Details type:', typeof details);
      console.log('✅ Details currentPrice:', details?.currentPrice);
      
      if (details) {
        console.log('📊 Details object:', {
          symbol: details.symbol,
          name: details.name,
          currentPrice: details.currentPrice,
          currency: details.currency,
        });

        if (details.currentPrice !== undefined && details.currentPrice !== null && details.priceAvailable !== false) {
          const priceStr = typeof details.currentPrice === 'number' 
            ? details.currentPrice.toFixed(4)
            : String(details.currentPrice);
          
          setFormData((prev) => ({
            ...prev,
            symbol: details.symbol,
            name: details.name || symbol.name || symbol.symbol,
            purchasePrice: priceStr,
            purchaseCurrency: details.currency || symbol.currency || 'USD',
          }));
          
          console.log('✅ Form updated with price:', {
            symbol: details.symbol,
            name: details.name,
            price: priceStr,
            currency: details.currency,
          });
        } else {
          console.warn('⚠️ currentPrice is not available in details:', details);
          // Update without price - user will need to enter manually
          setFormData((prev) => ({
            ...prev,
            symbol: details.symbol,
            name: details.name || symbol.name || symbol.symbol,
            purchaseCurrency: details.currency || symbol.currency || 'USD',
            // Leave purchasePrice empty so user can enter manually
          }));
          
          // Show a message to user (optional - you can add a toast/notification here)
          if (details.message) {
            console.info('ℹ️', details.message);
            // You could show a toast notification here
            // toast.info(details.message);
          }
          
          // Show visual indicator that price needs manual entry
          // The purchasePrice field will be empty, so user knows to enter it
        }
      } else {
        // If details not available, use suggestion data
        console.warn('⚠️ Stock details not available, using suggestion data');
        setFormData((prev) => ({
          ...prev,
          symbol: selectedSymbol,
          name: symbol.name || selectedSymbol,
          purchaseCurrency: symbol.currency || 'TRY',
        }));
        console.log('✅ Form updated with suggestion data:', {
          symbol: selectedSymbol,
          name: symbol.name || selectedSymbol,
          currency: symbol.currency || 'TRY',
        });
      }
    } catch (error: any) {
      console.error('❌ Error fetching stock details:', error);
      // Fallback to suggestion data - ensure symbol is set
      setFormData((prev) => ({
        ...prev,
        symbol: selectedSymbol,
        name: symbol.name || selectedSymbol,
        purchaseCurrency: symbol.currency || 'TRY',
      }));
      console.log('✅ Form updated with fallback data:', {
        symbol: selectedSymbol,
        name: symbol.name || selectedSymbol,
        currency: symbol.currency || 'TRY',
      });
    } finally {
      setLoadingStockDetails(false);
      // Reset selection flag after all updates are done
      setTimeout(() => {
        isSelectingSymbolRef.current = false;
      }, 500);
    }
  };

  const getAssetTypeColor = useCallback((type: string) => {
    const colors: Record<string, { light: string; dark: string }> = {
      stock: { 
        light: 'bg-blue-100 text-blue-800 border-2 border-blue-300', 
        dark: 'bg-blue-600/60 text-blue-50 border-2 border-blue-400 shadow-lg shadow-blue-500/60' 
      },
      gold: { 
        light: 'bg-yellow-100 text-yellow-800 border-2 border-yellow-300', 
        dark: 'bg-yellow-600/60 text-yellow-50 border-2 border-yellow-400 shadow-lg shadow-yellow-500/60' 
      },
      currency: { 
        light: 'bg-green-100 text-green-800 border-2 border-green-300', 
        dark: 'bg-green-600/60 text-green-50 border-2 border-green-400 shadow-lg shadow-green-500/60' 
      },
      cash: { 
        light: 'bg-gray-100 text-gray-800 border-2 border-gray-300', 
        dark: 'bg-gray-600/60 text-gray-50 border-2 border-gray-400 shadow-lg shadow-gray-500/60' 
      },
      silver: { 
        light: 'bg-slate-100 text-slate-800 border-2 border-slate-300', 
        dark: 'bg-slate-600/60 text-slate-50 border-2 border-slate-400 shadow-lg shadow-slate-500/60' 
      },
      fund: { 
        light: 'bg-purple-100 text-purple-800 border-2 border-purple-300', 
        dark: 'bg-purple-600/60 text-purple-50 border-2 border-purple-400 shadow-lg shadow-purple-500/60' 
      },
      crypto: { 
        light: 'bg-orange-100 text-orange-800 border-2 border-orange-300', 
        dark: 'bg-orange-600/60 text-orange-50 border-2 border-orange-400 shadow-lg shadow-orange-500/60' 
      },
    };
    const colorSet = colors[type] || { 
      light: 'bg-gray-100 text-gray-800 border-2 border-gray-300', 
      dark: 'bg-gray-600/60 text-gray-50 border-2 border-gray-400 shadow-lg shadow-gray-500/60' 
    };
    return theme === 'dark' ? colorSet.dark : colorSet.light;
  }, [theme]);

  const getAssetTypeLabel = useCallback((type: string) => {
    const labels: Record<string, string> = {
      stock: t('assetType.stock'),
      gold: t('assetType.gold'),
      silver: t('assetType.silver'),
      currency: t('assetType.currency'),
      cash: t('assetType.cash'),
      fund: t('assetType.fund'),
      crypto: t('assetType.crypto'),
    };
    return labels[type] || type.toUpperCase();
  }, [t]);

  const getAssetTypeIcon = useCallback((type: string, className = 'w-4 h-4') => {
    const props = {
      className,
      fill: 'none' as const,
      stroke: 'currentColor',
      viewBox: '0 0 24 24',
      'aria-hidden': true as const,
    };
    const key = type.toLowerCase();
    switch (key) {
      case 'stock':
        return (
          <svg {...props}>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 17l6-6 4 4 7-8" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 7h6v6" />
          </svg>
        );
      case 'gold':
        return (
          <svg {...props}>
            {/* gold bar / külçe */}
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 10l2-3h8l2 3v7a1 1 0 01-1 1H7a1 1 0 01-1-1v-7z"
            />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h8" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9.5 13h5M12 11v4" />
          </svg>
        );
      case 'silver':
        return (
          <svg {...props}>
            <circle cx="12" cy="12" r="7" strokeWidth={2} />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v6M9.5 12h5" />
          </svg>
        );
      case 'currency':
        return (
          <svg {...props}>
            <circle cx="12" cy="12" r="8" strokeWidth={2} />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 7v10M9.5 9.5c.5-.8 1.4-1.3 2.5-1.3 1.5 0 2.5.8 2.5 2s-1 2-2.5 2h-1c-1.5 0-2.5.8-2.5 2s1 2 2.5 2c1.1 0 2-.5 2.5-1.3"
            />
          </svg>
        );
      case 'cash':
        return (
          <svg {...props}>
            <rect x="3" y="6" width="18" height="12" rx="2" strokeWidth={2} />
            <circle cx="12" cy="12" r="2.5" strokeWidth={2} />
            <path strokeLinecap="round" strokeWidth={2} d="M7 12h.01M17 12h.01" />
          </svg>
        );
      case 'fund':
        return (
          <svg {...props}>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 19V9l4 3 4-6 4 5 4-3v11H4z"
            />
          </svg>
        );
      case 'crypto':
        return (
          <svg {...props}>
            <circle cx="12" cy="12" r="8" strokeWidth={2} />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M10 8h3.5a2 2 0 010 4H10V8zm0 4h4a2 2 0 010 4H10v-4zM11 7v1m0 8v1M13 7v1m0 8v1"
            />
          </svg>
        );
      default:
        return (
          <svg {...props}>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M7 7h10v10H7zM9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4"
            />
          </svg>
        );
    }
  }, []);

  const purchaseDateMs = useCallback((dateStr?: string) => {
    if (!dateStr) return 0;
    const t = new Date(
      /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? `${dateStr}T00:00:00` : dateStr
    ).getTime();
    return Number.isFinite(t) ? t : 0;
  }, []);

  const compareAssets = useCallback(
    (a: Asset, b: Asset, withinGroup = false) => {
      let comparison = 0;

      switch (sortBy) {
        case 'name':
          // Grouped view: sort by symbol inside the type group
          if (withinGroup) {
            comparison =
              a.symbol.localeCompare(b.symbol, language === 'tr' ? 'tr' : 'en', {
                sensitivity: 'base',
              }) ||
              a.name.localeCompare(b.name, language === 'tr' ? 'tr' : 'en', {
                sensitivity: 'base',
              });
          } else {
            comparison = a.name.localeCompare(b.name, language === 'tr' ? 'tr' : 'en', {
              sensitivity: 'base',
            });
          }
          break;
        case 'gainPercent':
          comparison = (a.gainPercent || 0) - (b.gainPercent || 0);
          break;
        case 'currentValue':
          comparison = (a.currentValueInTRY || 0) - (b.currentValueInTRY || 0);
          break;
        case 'type':
          comparison = getAssetTypeLabel(a.type).localeCompare(
            getAssetTypeLabel(b.type),
            language === 'tr' ? 'tr' : 'en'
          );
          break;
        case 'purchaseDate':
          comparison = purchaseDateMs(a.purchaseDate) - purchaseDateMs(b.purchaseDate);
          break;
        default:
          comparison = 0;
      }

      return sortOrder === 'asc' ? comparison : -comparison;
    },
    [sortBy, sortOrder, language, getAssetTypeLabel, purchaseDateMs]
  );

  const groupSortMetric = useCallback(
    (typeKey: string, list: Asset[]): number | string => {
      switch (sortBy) {
        case 'name':
        case 'type':
          return getAssetTypeLabel(typeKey).toLocaleLowerCase(language === 'tr' ? 'tr' : 'en');
        case 'gainPercent': {
          const gain = list.reduce((s, a) => s + (a.gainInTRY || 0), 0);
          const value = list.reduce((s, a) => s + (a.currentValueInTRY || 0), 0);
          const cost = value - gain;
          return cost > 0 ? gain / cost : 0;
        }
        case 'currentValue':
          return list.reduce((s, a) => s + (a.currentValueInTRY || 0), 0);
        case 'purchaseDate': {
          const times = list.map((a) => purchaseDateMs(a.purchaseDate)).filter((t) => t > 0);
          if (times.length === 0) return 0;
          return Math.min(...times);
        }
        default:
          return 0;
      }
    },
    [sortBy, getAssetTypeLabel, language, purchaseDateMs]
  );

  // Filter and sort assets (flat list when not grouped)
  const filteredAndSortedAssets = useMemo(() => {
    let filtered = assets;

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = assets.filter((asset) => {
        const assetTypeLabel = getAssetTypeLabel(asset.type).toLowerCase();
        return (
          asset.name.toLowerCase().includes(query) ||
          asset.symbol.toLowerCase().includes(query) ||
          asset.type.toLowerCase().includes(query) ||
          assetTypeLabel.includes(query)
        );
      });
    }

    return [...filtered].sort((a, b) => compareAssets(a, b, false));
  }, [assets, searchQuery, compareAssets, getAssetTypeLabel]);

  const TYPE_GROUP_ORDER = ['stock', 'fund', 'crypto', 'gold', 'silver', 'currency', 'cash'] as const;

  const groupedAssets = useMemo(() => {
    if (!groupByType) return null;

    // Search-filtered only; sort is applied per group + across groups by aggregate
    let filtered = assets;
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = assets.filter((asset) => {
        const assetTypeLabel = getAssetTypeLabel(asset.type).toLowerCase();
        return (
          asset.name.toLowerCase().includes(query) ||
          asset.symbol.toLowerCase().includes(query) ||
          asset.type.toLowerCase().includes(query) ||
          assetTypeLabel.includes(query)
        );
      });
    }

    const map = new Map<string, Asset[]>();
    for (const asset of filtered) {
      const key = (asset.type || 'other').toLowerCase();
      const list = map.get(key);
      if (list) list.push(asset);
      else map.set(key, [asset]);
    }

    const locale = language === 'tr' ? 'tr' : 'en';
    const groups = Array.from(map.entries()).map(([type, list]) => {
      const sortedInside = [...list].sort((a, b) => compareAssets(a, b, true));
      return {
        type,
        label: getAssetTypeLabel(type),
        assets: sortedInside,
        totalValueInTRY: sortedInside.reduce((s, a) => s + (a.currentValueInTRY || 0), 0),
        totalGainInTRY: sortedInside.reduce((s, a) => s + (a.gainInTRY || 0), 0),
        metric: groupSortMetric(type, sortedInside),
      };
    });

    groups.sort((ga, gb) => {
      const ma = ga.metric;
      const mb = gb.metric;
      let comparison = 0;
      if (typeof ma === 'string' && typeof mb === 'string') {
        comparison = ma.localeCompare(mb, locale, { sensitivity: 'base' });
      } else {
        comparison = Number(ma) - Number(mb);
      }
      if (comparison === 0) {
        const ia = TYPE_GROUP_ORDER.indexOf(ga.type as (typeof TYPE_GROUP_ORDER)[number]);
        const ib = TYPE_GROUP_ORDER.indexOf(gb.type as (typeof TYPE_GROUP_ORDER)[number]);
        const ra = ia === -1 ? 999 : ia;
        const rb = ib === -1 ? 999 : ib;
        if (ra !== rb) return ra - rb;
        return ga.label.localeCompare(gb.label, locale);
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return groups.map(({ type, label, assets: groupList, totalValueInTRY, totalGainInTRY }) => {
      const totalCostInTRY = totalValueInTRY - totalGainInTRY;
      const gainPercent =
        totalCostInTRY > 0 ? (totalGainInTRY / totalCostInTRY) * 100 : 0;
      return {
        type,
        label,
        assets: groupList,
        totalValueInTRY,
        totalGainInTRY,
        gainPercent,
      };
    });
  }, [
    groupByType,
    assets,
    searchQuery,
    compareAssets,
    groupSortMetric,
    getAssetTypeLabel,
    language,
    sortOrder,
  ]);

  type PortfolioTableRow =
    | {
        kind: 'header';
        group: {
          type: string;
          label: string;
          assets: Asset[];
          totalValueInTRY: number;
          totalGainInTRY: number;
          gainPercent: number;
        };
      }
    | { kind: 'asset'; asset: Asset };

  const tableRows = useMemo<PortfolioTableRow[]>(() => {
    if (groupByType && groupedAssets) {
      const rows: PortfolioTableRow[] = [];
      for (const group of groupedAssets) {
        rows.push({ kind: 'header', group });
        if (expandedGroups.has(group.type)) {
          for (const asset of group.assets) {
            rows.push({ kind: 'asset', asset });
          }
        }
      }
      return rows;
    }
    return filteredAndSortedAssets.map((asset) => ({ kind: 'asset', asset }));
  }, [groupByType, groupedAssets, expandedGroups, filteredAndSortedAssets]);

  const formatCurrency = useCallback((value: number, currency: string = 'TRY') => {
    // Convert to selected currency if needed
    let displayValue = value;
    let displayCurrency = currency;
    
    // If value is already in selected currency, no conversion needed
    if (currency === selectedCurrency) {
      displayCurrency = selectedCurrency;
    } else {
      // First convert to TRY if not already
      if (currency !== 'TRY') {
        const rateKey = `${currency}_TRY`;
        const rate = exchangeRates.get(rateKey);
        if (rate) {
          displayValue = value * rate; // Now in TRY
        }
      }
      // Then convert from TRY to selected currency if needed
      if (selectedCurrency !== 'TRY') {
        displayValue = convertFromTRY(displayValue, selectedCurrency);
      }
      displayCurrency = selectedCurrency;
    }
    
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: displayCurrency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(displayValue);
  }, [selectedCurrency, exchangeRates, convertFromTRY]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
        <Navigation />
        <div className="max-w-[96rem] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-48 mb-8"></div>
            <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
      <Navigation />
      <div className="max-w-[96rem] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
            {t('portfolio.title')}
          </h1>
        </div>

        {isLimitedUser && (
          <div className="mb-6 rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-900/20 px-4 py-3 text-sm text-amber-900 dark:text-amber-100">
            {!user ? t('auth.guestBanner') : t('auth.pendingBanner')}
          </div>
        )}
          
        {/* Loading Overlay for Price Update */}
        {updatingPrices && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-[99999] pointer-events-auto" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 99999 }}>
            <div className="bg-transparent border-0 shadow-none rounded-none p-8 max-w-md w-full mx-4" style={{ position: 'relative', zIndex: 99999 }}>
              <div className="text-center">
                {/* Currency Icons Dancing Animation */}
                <div className="relative h-32 flex items-center justify-center gap-8">
                  {/* Dollar Icon - Green */}
                  <div
                    className="text-6xl"
                    style={{
                      animation: 'dance 2s ease-in-out infinite',
                      animationDelay: '0s',
                      filter: 'drop-shadow(0 4px 8px rgba(16, 185, 129, 0.4))',
                    }}
                  >
                    💵
                  </div>
                  
                  {/* Gold Icon - Yellow/Amber */}
                  <div
                    className="text-6xl"
                    style={{
                      animation: 'dance 2s ease-in-out infinite',
                      animationDelay: '0.3s',
                      filter: 'drop-shadow(0 4px 8px rgba(245, 158, 11, 0.4))',
                    }}
                  >
                    🪙
                  </div>
                  
                  {/* Turkish Lira Icon - Red */}
                  <div
                    className="text-6xl font-bold"
                    style={{
                      animation: 'dance 2s ease-in-out infinite',
                      animationDelay: '0.6s',
                      color: '#ef4444',
                      filter: 'drop-shadow(0 4px 8px rgba(239, 68, 68, 0.4))',
                    }}
                  >
                    ₺
                  </div>
                </div>
                
                {/* Loading Text at Bottom */}
                <div className="mt-6">
                  <p className="text-sm text-white font-medium drop-shadow-md">
                    Varlıkların değerlemesi yapılıyor...
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Error message */}
        {priceUpdateError && (
          <div className="mt-4 p-4 bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-800 rounded-lg">
            <p className="text-sm text-yellow-800 dark:text-yellow-200">
              ⚠️ {priceUpdateError}
            </p>
            <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-1">
              {typeof window !== 'undefined' && window.location.hostname === 'localhost'
                ? 'Make sure the API server is running on http://localhost:3001'
                : 'API server is not configured. Please set NEXT_PUBLIC_API_URL environment variable.'}
            </p>
            {typeof window !== 'undefined' && window.location.hostname === 'localhost' && (
              <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-1">
                Test: <a href="http://localhost:3001/health" target="_blank" className="underline">http://localhost:3001/health</a>
              </p>
            )}
          </div>
        )}

        {/* Summary Cards — value size scales down on narrower viewports */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6 mb-8">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-4 sm:p-5 lg:p-6 shadow-sm min-w-0">
            <div className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400 mb-1.5 sm:mb-2 leading-snug">
              {t('portfolio.totalPortfolioValue')}
            </div>
            <div className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 dark:text-gray-100 tabular-nums break-words leading-tight">
              {formatCurrency(totalValue, 'TRY')}
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-4 sm:p-5 lg:p-6 shadow-sm min-w-0">
            <div className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400 mb-1.5 sm:mb-2 leading-snug">
              {t('portfolio.totalGainLoss')}
            </div>
            <div
              className={`text-xl sm:text-2xl lg:text-3xl font-bold tabular-nums break-words leading-tight ${
                totalGain >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
              }`}
            >
              {totalGain >= 0 ? '+' : ''}
              {formatCurrency(totalGain, 'TRY')}
            </div>
            <div
              className={`text-xs sm:text-sm mt-1 tabular-nums ${
                totalGainPercent >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
              }`}
            >
              {totalGainPercent >= 0 ? '+' : ''}
              {totalGainPercent.toFixed(2)}%
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-4 sm:p-5 lg:p-6 shadow-sm min-w-0">
            <div className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400 mb-1.5 sm:mb-2 leading-snug">
              {t('portfolio.totalAssets')}
            </div>
            <div className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 dark:text-gray-100 tabular-nums leading-tight">
              {assets.length}
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-4 sm:p-5 lg:p-6 shadow-sm min-w-0">
            <div className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400 mb-1.5 sm:mb-2 leading-snug">
              {t('portfolio.totalPurchaseValueAtCurrentBuyPrice')}
            </div>
            <div className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 dark:text-gray-100 tabular-nums break-words leading-tight">
              {formatCurrency(totalPurchaseValueAtCurrentBuyPrice, 'TRY')}
            </div>
          </div>
        </div>

        {/* Assets Table */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 pt-5 pb-4 border-b border-gray-200 dark:border-gray-700 space-y-3">
            <input
              ref={importFileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleImportFileSelected}
            />

            {/*
              Row 1: Varlıklar (section title)
              Row 2: Güncel Fiyat (left) | [DB][menü][Varlık Ekle] (right)
              Row 3: Arama (left) | [sıralama][↑↓][grup] (right)
            */}
            <div className="space-y-4">
              <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100 leading-tight -mt-0.5">
                {t('portfolio.assets')}
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_19.5rem] gap-x-3 gap-y-2 items-center">
                <div className="flex items-center justify-start min-w-0">
                  <button
                    type="button"
                    onClick={handleRefreshPrices}
                    disabled={updatingPrices || priceRefreshBlocked || assets.length === 0}
                    title={
                      priceRefreshUsedToday
                        ? t('auth.limitPriceRefresh')
                        : Number.isFinite(dailyValuationLimit)
                          ? `${t('portfolio.refreshPricesHint')} (${priceRefreshCountToday}/${dailyValuationLimit})`
                          : t('portfolio.refreshPricesHint')
                    }
                    aria-label={t('portfolio.refreshPrices')}
                    className={`h-10 inline-flex items-center gap-1.5 rounded-lg border-2 px-3 text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed shrink-0 ${
                      updatingPrices
                        ? 'border-sky-500 bg-sky-500 text-white dark:border-sky-400 dark:bg-sky-500'
                        : 'border-sky-500 text-sky-700 bg-transparent dark:border-sky-400 dark:text-sky-300 hover:bg-sky-500 hover:text-white dark:hover:bg-sky-500 dark:hover:text-white'
                    }`}
                  >
                    {updatingPrices ? (
                      <svg className="h-4 w-4 animate-spin shrink-0" fill="none" viewBox="0 0 24 24" aria-hidden>
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                    ) : (
                      <svg className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                        />
                      </svg>
                    )}
                    <span className="whitespace-nowrap">
                      {updatingPrices ? t('common.loading') : t('portfolio.refreshPrices')}
                    </span>
                  </button>
                </div>

                {/* Top-right rail: icons + stretched Add — same width as sort rail */}
                <div className="grid grid-cols-[2.5rem_2.5rem_minmax(0,1fr)] gap-2 w-full max-w-[19.5rem] md:max-w-none justify-self-end">
                  {isApproved ? (
                    <button
                      type="button"
                      onClick={syncPortfolioToDatabase}
                      disabled={syncingPortfolio}
                      aria-label={t('portfolio.syncToDatabase')}
                      title={t('portfolio.syncToDatabase')}
                      className={`h-10 w-10 inline-flex items-center justify-center rounded-lg border transition-colors disabled:opacity-60 disabled:cursor-wait ${
                        syncingPortfolio
                          ? 'border-emerald-400 bg-emerald-50 text-emerald-700 dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : 'border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 hover:border-emerald-400 hover:text-emerald-700 dark:hover:border-emerald-500 dark:hover:text-emerald-300'
                      }`}
                    >
                      {syncingPortfolio ? (
                        <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden>
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          />
                        </svg>
                      ) : (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                          <ellipse cx="12" cy="5" rx="7" ry="2.5" strokeWidth={1.75} />
                          <path strokeLinecap="round" strokeWidth={1.75} d="M5 5v4.5c0 1.38 3.13 2.5 7 2.5s7-1.12 7-2.5V5" />
                          <path strokeLinecap="round" strokeWidth={1.75} d="M5 9.5V14c0 1.38 3.13 2.5 7 2.5s7-1.12 7-2.5V9.5" />
                          <path strokeLinecap="round" strokeWidth={1.75} d="M5 14v4.5c0 1.38 3.13 2.5 7 2.5s7-1.12 7-2.5V14" />
                        </svg>
                      )}
                    </button>
                  ) : (
                    <div className="h-10 w-10" aria-hidden />
                  )}
                  <div className="relative" ref={assetsMenuRef}>
                    <button
                      type="button"
                      onClick={() => setShowAssetsMenu((open) => !open)}
                      className={`h-10 w-10 inline-flex items-center justify-center rounded-lg border transition-colors ${
                        showAssetsMenu
                          ? 'border-sky-400 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/50 dark:text-sky-300'
                          : 'border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                      }`}
                      aria-haspopup="menu"
                      aria-expanded={showAssetsMenu}
                      aria-label={t('portfolio.assetsMenu') || 'Varlık menüsü'}
                      title={t('portfolio.assetsMenu') || 'Varlık menüsü'}
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7h16M4 12h16M4 17h16" />
                      </svg>
                    </button>
                    {showAssetsMenu && (
                      <div
                        role="menu"
                        className="absolute right-0 top-[calc(100%+0.4rem)] z-40 min-w-[12.5rem] rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 shadow-lg shadow-slate-900/10 overflow-hidden animate-fade-in"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setShowAssetsMenu(false);
                            handleExportAssets();
                          }}
                          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/80 transition-colors"
                        >
                          <svg className="w-4 h-4 shrink-0 text-sky-600 dark:text-sky-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V4" />
                          </svg>
                          {t('portfolio.exportAssets')}
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setShowAssetsMenu(false);
                            importFileInputRef.current?.click();
                          }}
                          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/80 transition-colors border-t border-slate-100 dark:border-slate-700"
                        >
                          <svg className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V6a2 2 0 012-2h12a2 2 0 012 2v2M7 14l5-5m0 0l5 5m-5-5v12" />
                          </svg>
                          {t('portfolio.importAssets')}
                        </button>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (atPendingAssetLimit) {
                        toast.show(t('auth.limitMaxAssets'), 'error');
                        return;
                      }
                      resetForm();
                      setShowAddModal(true);
                      setShowAssetsMenu(false);
                      setFundSearchQuery('');
                      setFundSuggestions([]);
                      setShowFundSuggestions(false);
                    }}
                    disabled={atPendingAssetLimit}
                    title={atPendingAssetLimit ? t('auth.limitMaxAssets') : t('portfolio.addAsset')}
                    className="h-10 w-full min-w-0 px-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium inline-flex items-center justify-center gap-1.5 shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    <span className="whitespace-nowrap truncate">{t('portfolio.addAsset')}</span>
                  </button>
                </div>

                <div className="relative min-w-0 w-full">
                  <div className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-gray-400">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t('portfolio.searchAssets') || 'Varlık ara... (isim, sembol, tip)'}
                    className="w-full h-10 pl-10 pr-10 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  )}
                </div>

                {/* Bottom-right rail: sort box fills so its left edge aligns with DB sync */}
                <div className="grid grid-cols-[minmax(0,1fr)_2.5rem_2.5rem] gap-2 w-full max-w-[19.5rem] md:max-w-none justify-self-end">
                  <FormSelect
                    value={sortBy}
                    onChange={(value) => setSortBy(value as typeof sortBy)}
                    options={[
                      { value: 'name', label: t('portfolio.sortByName') || 'İsme Göre' },
                      { value: 'gainPercent', label: t('portfolio.sortByGain') || 'Kar Oranına Göre' },
                      { value: 'currentValue', label: t('portfolio.sortByValue') || 'Değere Göre' },
                      { value: 'type', label: t('portfolio.sortByType') || 'Tipe Göre' },
                      { value: 'purchaseDate', label: t('portfolio.sortByDate') || 'Tarihe Göre' },
                    ]}
                    className="w-full min-w-0"
                  />
                  <button
                    type="button"
                    onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                    className="h-10 w-10 shrink-0 border border-slate-300 dark:border-slate-600 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors inline-flex items-center justify-center text-slate-700 dark:text-slate-200"
                    title={sortOrder === 'asc' ? (t('portfolio.sortDesc') || 'Azalan') : (t('portfolio.sortAsc') || 'Artan')}
                  >
                    {sortOrder === 'asc' ? (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setGroupByType((on) => !on)}
                    aria-pressed={groupByType}
                    aria-label={t('portfolio.groupByType')}
                    title={groupByType ? t('portfolio.groupByTypeOn') : t('portfolio.groupByType')}
                    className={`h-10 w-10 shrink-0 rounded-lg border transition-colors inline-flex items-center justify-center ${
                      groupByType
                        ? 'border-sky-400 bg-sky-50 text-sky-800 dark:border-sky-500 dark:bg-sky-950/50 dark:text-sky-200'
                        : 'border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 8l8-4 8 4-8 4-8-4z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 12l8 4 8-4"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 16l8 4 8-4"
                      />
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            {searchQuery && (
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {filteredAndSortedAssets.length} {t('portfolio.results')} {t('portfolio.found') || 'bulundu'}
              </div>
            )}
          </div>
          <div className="overflow-x-auto assets-table-scroll nice-scroll">
            <table className={`assets-table w-full${groupByType ? ' assets-table--grouped' : ''}`}>
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  {!groupByType && (
                    <th className="text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                      {t('portfolio.assetType') || 'Varlık Tipi'}
                    </th>
                  )}
                  <th className="text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                    {t('portfolio.asset')}
                  </th>
                  <th className="text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                    {t('portfolio.quantity')}
                  </th>
                  <th className="text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                    {t('portfolio.purchasePrice')}
                  </th>
                  <th className="text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                    {t('portfolio.purchaseDate')}
                  </th>
                  <th className="text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                    {t('portfolio.currentPrice')}
                  </th>
                  <th className="text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                    {t('portfolio.currentValue')}
                  </th>
                  <th className="text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                    {t('portfolio.gainLoss')}
                  </th>
                  <th className="text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                    {t('portfolio.actions')}
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {filteredAndSortedAssets.length === 0 ? (
                  <tr>
                    <td colSpan={groupByType ? 8 : 9} className="py-8 text-center text-gray-500 dark:text-gray-400">
                      {searchQuery ? (
                        <div>
                          <p className="text-lg font-medium mb-2">{t('portfolio.noAssetsFound') || 'Varlık bulunamadı'}</p>
                          <p className="text-sm">{t('portfolio.tryDifferentSearch') || 'Farklı bir arama terimi deneyin'}</p>
                        </div>
                      ) : (
                        <div>
                          <p className="text-lg font-medium mb-2">{t('portfolio.noAssets') || 'Henüz varlık eklenmemiş'}</p>
                          <button
                            onClick={() => {
                              resetForm();
                              setShowAddModal(true);
                            }}
                            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                          >
                            {t('portfolio.addFirstAsset') || 'İlk Varlığı Ekle'}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ) : (
                  tableRows.map((row) => {
                    if (row.kind === 'header') {
                      const groupMeta = row.group;
                      const expanded = expandedGroups.has(groupMeta.type);
                      const accent = GROUP_ACCENT[groupMeta.type] || {
                        bar: 'border-l-gray-400 bg-slate-100/90 dark:bg-slate-800/50',
                        icon: 'bg-gray-500/15 text-gray-700 dark:text-gray-200',
                        row: 'border-l-gray-400/40',
                      };
                      return (
                        <tr key={`group-${groupMeta.type}`} className="group-type-header">
                          <td
                            colSpan={8}
                            className="!py-0 !px-0 border-t-2 border-slate-200 dark:border-slate-600"
                          >
                            <button
                              type="button"
                              onClick={() => toggleGroup(groupMeta.type)}
                              aria-expanded={expanded}
                              className={`w-full flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 border-l-4 text-left cursor-pointer hover:brightness-[0.98] dark:hover:brightness-110 transition ${accent.bar}`}
                            >
                              <span
                                className={`inline-flex items-center justify-center w-8 h-8 rounded-lg shrink-0 ${accent.icon}`}
                                title={groupMeta.label}
                              >
                                {getAssetTypeIcon(groupMeta.type, 'w-5 h-5')}
                              </span>
                              <span className="text-sm font-bold tracking-wide text-slate-900 dark:text-slate-50">
                                {groupMeta.label}
                              </span>
                              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                                {t('portfolio.groupCount').replace(
                                  '{count}',
                                  String(groupMeta.assets.length)
                                )}
                              </span>
                              <span className="text-xs text-slate-600 dark:text-slate-300 sm:ml-auto tabular-nums">
                                {formatCurrency(groupMeta.totalValueInTRY, 'TRY')}
                                <span
                                  className={
                                    groupMeta.totalGainInTRY >= 0
                                      ? ' text-green-600 dark:text-green-400'
                                      : ' text-red-600 dark:text-red-400'
                                  }
                                >
                                  {' '}
                                  ({groupMeta.totalGainInTRY >= 0 ? '+' : ''}
                                  {formatCurrency(groupMeta.totalGainInTRY, 'TRY')}
                                  {' · '}
                                  {groupMeta.gainPercent >= 0 ? '+' : ''}
                                  {groupMeta.gainPercent.toFixed(2)}%)
                                </span>
                              </span>
                              <svg
                                className={`w-4 h-4 shrink-0 text-slate-500 dark:text-slate-400 transition-transform ${
                                  expanded ? 'rotate-180' : ''
                                }`}
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                aria-hidden
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M19 9l-7 7-7-7"
                                />
                              </svg>
                            </button>
                          </td>
                        </tr>
                      );
                    }

                    const asset = row.asset;
                    const typeKey = asset.type.toLowerCase();
                    const rowAccent = GROUP_ACCENT[typeKey]?.row || 'border-l-gray-400/40';
                    return (
                  <tr
                    key={asset.id}
                    className={`hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${
                      groupByType ? `border-l-4 ${rowAccent}` : ''
                    }`}
                  >
                    {!groupByType && (
                    <td className="whitespace-nowrap">
                      <span
                        className={`inline-flex items-center justify-center px-2.5 py-1 text-xs font-bold rounded-md whitespace-nowrap transition-all duration-200 ${
                          asset.type.toLowerCase() === 'stock' 
                            ? 'bg-blue-500 text-white border border-blue-400 shadow-md shadow-blue-500/30'
                            : asset.type.toLowerCase() === 'gold'
                            ? 'bg-yellow-500 text-white border border-yellow-400 shadow-md shadow-yellow-500/30'
                            : asset.type.toLowerCase() === 'currency'
                            ? 'bg-green-500 text-white border border-green-400 shadow-md shadow-green-500/30'
                            : asset.type.toLowerCase() === 'cash'
                            ? 'bg-indigo-500 text-white border border-indigo-300 shadow-md shadow-indigo-500/30'
                            : asset.type.toLowerCase() === 'silver'
                            ? 'bg-slate-500 text-white border border-slate-400 shadow-md shadow-slate-500/30'
                            : asset.type.toLowerCase() === 'fund'
                            ? 'bg-purple-500 text-white border border-purple-400 shadow-md shadow-purple-500/30'
                            : asset.type.toLowerCase() === 'crypto'
                            ? 'bg-orange-500 text-white border border-orange-400 shadow-md shadow-orange-500/30'
                            : 'bg-gray-500 text-white border border-gray-400 shadow-md shadow-gray-500/30'
                        }`}
                      >
                        {getAssetTypeLabel(asset.type)}
                      </span>
                    </td>
                    )}
                    <td className="assets-table-name">
                      <div className="flex flex-col min-w-0">
                        <div className="name-line text-sm font-medium text-gray-900 dark:text-gray-100" title={asset.name}>
                          {asset.name}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {asset.symbol}
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                      {asset.quantity.toLocaleString()}
                    </td>
                    <td className="whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                      {(() => {
                        // For crypto, always use USD
                        const displayCurrency = asset.type.toLowerCase() === 'crypto' ? 'USD' : asset.purchaseCurrency;
                        const displayPrice = asset.type.toLowerCase() === 'crypto' && asset.purchaseCurrency === 'TRY' 
                          ? asset.purchasePrice / (exchangeRates.get('USD_TRY') || 1)
                          : asset.purchasePrice;
                        const usdTryRate = exchangeRates.get('USD_TRY') || 1;
                        return (
                          <>
                            <div>{formatCurrency(displayPrice, displayCurrency)}</div>
                            {displayCurrency !== 'TRY' && displayCurrency && usdTryRate > 1 && (
                              <div className="text-xs text-gray-500 dark:text-gray-400">
                                ≈ {formatCurrency(
                                  displayPrice * usdTryRate,
                                  'TRY'
                                )}
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </td>
                    <td className="whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                      {asset.purchaseDate
                        ? new Date(
                            /^\d{4}-\d{2}-\d{2}$/.test(asset.purchaseDate)
                              ? `${asset.purchaseDate}T00:00:00`
                              : asset.purchaseDate
                          ).toLocaleDateString(language === 'tr' ? 'tr-TR' : 'en-US', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })
                        : '—'}
                    </td>
                    <td className="whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                      {(() => {
                        // For crypto, always use USD
                        const displayCurrency = asset.type.toLowerCase() === 'crypto' ? 'USD' : (asset.currentCurrency || asset.purchaseCurrency);
                        const displayPrice = asset.type.toLowerCase() === 'crypto' && asset.currentCurrency === 'TRY'
                          ? asset.currentPrice / (exchangeRates.get('USD_TRY') || 1)
                          : asset.currentPrice;
                        const usdTryRate = exchangeRates.get('USD_TRY') || 1;
                        return (
                          <>
                            <div>{formatCurrency(displayPrice, displayCurrency)}</div>
                            {displayCurrency !== 'TRY' && displayCurrency && usdTryRate > 1 && (
                              <div className="text-xs text-gray-500 dark:text-gray-400">
                                ≈ {formatCurrency(
                                  displayPrice * usdTryRate,
                                  'TRY'
                                )}
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </td>
                    <td className="whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">
                      {(() => {
                        // For crypto, always use USD
                        const displayCurrency = asset.type.toLowerCase() === 'crypto' ? 'USD' : (asset.currentCurrency || asset.purchaseCurrency);
                        const displayValue = asset.type.toLowerCase() === 'crypto' && asset.currentCurrency === 'TRY'
                          ? asset.currentValue / (exchangeRates.get('USD_TRY') || 1)
                          : asset.currentValue;
                        const usdTryRate = exchangeRates.get('USD_TRY') || 1;
                        return (
                          <>
                            <div>{formatCurrency(displayValue, displayCurrency)}</div>
                            {displayCurrency !== 'TRY' && displayCurrency && usdTryRate > 1 && (
                              <div className="text-xs text-gray-500 dark:text-gray-400">
                                ≈ {formatCurrency(asset.currentValueInTRY || (displayValue * usdTryRate), 'TRY')}
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </td>
                    <td className="whitespace-nowrap">
                      <div
                        className={`text-sm font-medium ${
                          asset.gain >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {asset.gain >= 0 ? '+' : ''}
                        {formatCurrency(asset.gain, asset.purchaseCurrency)}
                      </div>
                      <div
                        className={`text-xs ${
                          asset.gainPercent >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {asset.gainPercent >= 0 ? '+' : ''}
                        {asset.gainPercent.toFixed(2)}%
                      </div>
                      {asset.purchaseCurrency !== 'TRY' && (
                        <div className={`text-xs text-gray-500 dark:text-gray-400 mt-1 ${
                          asset.gainInTRY >= 0 ? '' : 'text-red-600 dark:text-red-400'
                        }`}>
                          ≈ {asset.gainInTRY >= 0 ? '+' : ''}
                          {formatCurrency(
                            asset.gainInTRY || (asset.gain * (exchangeRates.get(`${asset.type.toLowerCase() === 'crypto' ? 'USD' : asset.purchaseCurrency}_TRY`) || 1)),
                            'TRY'
                          )}
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleEditAsset(asset)}
                          className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 transition-colors"
                          title={t('portfolio.editAsset')}
                        >
                          <svg
                            className="w-5 h-5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                            />
                          </svg>
                        </button>
                        <button
                          onClick={() => handleDeleteAsset(asset)}
                          className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 transition-colors"
                          title={t('portfolio.deleteAsset')}
                        >
                          <svg
                            className="w-5 h-5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add Asset Modal */}
      {showAddModal && (
        <div className="fixed inset-0 asset-modal-backdrop flex items-center justify-center z-[9999] p-4" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}>
          <div className="asset-modal rounded-2xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto modal-content nice-scroll animate-slide-up" style={{ overflowX: 'visible', position: 'relative' }}>
            <div className="flex justify-between items-center mb-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-sky-600 dark:text-sky-400 mb-1">Portfolio</p>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
                  {t('portfolio.addNewAsset')}
                </h2>
              </div>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  resetForm();
                }}
                className="h-9 w-9 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-xl leading-none"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAddAsset();
              }}
              className="space-y-5"
            >
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('portfolio.assetType')}
                </label>
                <FormSelect
                  value={formData.type}
                  onChange={handleAssetTypeChange}
                  options={assetTypeOptions}
                  placeholder="Varlık Tipi Seçin"
                  required
                  aria-label={t('portfolio.assetType')}
                />
              </div>

              <div className="relative mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('portfolio.symbol')}
                </label>
                {formData.type === 'stock' ? (
                  <>
                    <div className="relative">
                      <input
                        type="text"
                        value={formData.symbol || ''}
                        onChange={(e) => {
                          const value = e.target.value;
                          console.log('Symbol input changed:', value);
                          setSymbolSearchQuery(value);
                          setFormData((prev) => ({ ...prev, symbol: value }));
                          // Reset selection flag when user types
                          isSelectingSymbolRef.current = false;
                        }}
                        onFocus={() => {
                          console.log('Symbol input focused, suggestions:', symbolSuggestions.length);
                          if (symbolSuggestions.length > 0 && !isSelectingSymbolRef.current) {
                            setShowSymbolSuggestions(true);
                          }
                        }}
                        onBlur={(e) => {
                          // If we're selecting a symbol, don't hide suggestions
                          if (isSelectingSymbolRef.current) {
                            // Reset flag after a short delay
                            setTimeout(() => {
                              isSelectingSymbolRef.current = false;
                            }, 200);
                            return;
                          }
                          
                          // Use a delay to ensure click event fires first
                          setTimeout(() => {
                            // Only hide if we're not selecting and suggestions are still open
                            if (!isSelectingSymbolRef.current && showSymbolSuggestions) {
                              setShowSymbolSuggestions(false);
                            }
                          }, 250);
                        }}
                        className={`w-full px-3 pr-10 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 ${
                          formErrors.symbol 
                            ? 'border-red-500 dark:border-red-500' 
                            : 'border-gray-300 dark:border-gray-600'
                        }`}
                        placeholder={t('portfolio.searchStockPlaceholder')}
                        required
                        autoComplete="off"
                      />
                      {formErrors.symbol && (
                        <p className="mt-1 text-sm text-red-600 dark:text-red-400">{formErrors.symbol}</p>
                      )}
                      {/* Loading or Results Indicator */}
                      {loadingStockDetails ? (
                        <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                          <svg className="animate-spin h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                        </div>
                      ) : symbolSearchQuery.length > 0 && symbolSuggestions.length > 0 && (
                        <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                          <span className="text-xs text-gray-400">{symbolSuggestions.length} {t('portfolio.results')}</span>
                        </div>
                      )}
                    </div>
                    {showSymbolSuggestions && symbolSuggestions.length > 0 && (
                      <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg max-h-60 overflow-y-auto nice-scroll symbol-suggestion-list">
                        {symbolSuggestions.map((suggestion) => (
                          <button
                            key={suggestion.symbol}
                            type="button"
                            onMouseDown={(e) => {
                              // Mark that we're selecting - prevent blur from closing dropdown
                              isSelectingSymbolRef.current = true;
                              // Prevent default to stop blur, but allow click
                              e.preventDefault();
                              e.stopPropagation();
                              console.log('MouseDown on suggestion:', suggestion.symbol);
                            }}
                            onClick={async (e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              console.log('✅ Click on suggestion:', suggestion.symbol);
                              // Mark that we're done with mouse interaction
                              isSelectingSymbolRef.current = false;
                              // Close suggestions immediately
                              setShowSymbolSuggestions(false);
                              // Handle selection immediately
                              console.log('📞 Calling handleSymbolSelect with:', suggestion);
                              try {
                                await handleSymbolSelect(suggestion);
                                console.log('✅ handleSymbolSelect completed');
                              } catch (error) {
                                console.error('❌ Error in handleSymbolSelect:', error);
                              }
                            }}
                            className="symbol-suggestion-item w-full text-left px-4 py-3 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors border-b border-gray-100 dark:border-gray-700 last:border-b-0 cursor-pointer"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex-1">
                                <div className="font-medium text-gray-900 dark:text-gray-100">
                                  {suggestion.symbol}
                                </div>
                                <div className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                                  {suggestion.name}
                                </div>
                                <div className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                                  {suggestion.exchange} • {suggestion.currency}
                                </div>
                              </div>
                              <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                              </svg>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                    {symbolSearchQuery.length > 0 && symbolSuggestions.length === 0 && !loadingStockDetails && (
                      <div className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        {t('portfolio.noResultsFound')}
                      </div>
                    )}
                  </>
                ) : formData.type === 'gold' ? (
                  // Gold symbol dropdown
                  <div className="relative z-50">
                    {loadingGoldTypes ? (
                      <div className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 flex items-center gap-2">
                        <svg className="animate-spin h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{t('portfolio.loadingGoldTypes')}</span>
                      </div>
                    ) : (
                      <FormSelect
                        value={formData.symbol}
                        onChange={handleGoldSymbolChange}
                        options={goldTypes
                          .filter((goldType) => !isSilverGoldListItem(goldType))
                          .map((goldType) => ({
                          value: goldType.kod,
                          label: goldType.widgetAciklama,
                        }))}
                        placeholder={t('portfolio.selectGoldType')}
                        required
                        aria-label={t('portfolio.selectGoldType')}
                      />
                    )}
                  </div>
                ) : formData.type === 'currency' ? (
                  // Currency symbol dropdown
                  <div className="relative">
                    {loadingCurrencyTypes ? (
                      <div className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 flex items-center gap-2">
                        <svg className="animate-spin h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{t('portfolio.loadingCurrencyTypes')}</span>
                      </div>
                    ) : (
                      <FormSelect
                        value={formData.symbol}
                        onChange={handleCurrencySymbolChange}
                        options={currencyTypes.map((currencyType) => ({
                          value: currencyType.kod,
                          label: currencyType.widgetAciklama,
                        }))}
                        placeholder={t('portfolio.selectCurrencyType')}
                        variant="panel"
                        panelRows={8}
                        required
                        aria-label={t('portfolio.selectCurrencyType')}
                      />
                    )}
                  </div>
                ) : formData.type === 'cash' ? (
                  // Cash symbol dropdown (USD, EUR, TRY)
                  <FormSelect
                    value={formData.symbol}
                    onChange={handleCashSymbolChange}
                    options={cashOptions}
                    placeholder={t('portfolio.selectCurrency')}
                    required
                    aria-label={t('portfolio.selectCurrency')}
                  />
                ) : formData.type === 'fund' ? (
                  // Fund symbol dropdown
                  <div className="relative z-50">
                    {loadingFundList ? (
                      <div className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 flex items-center gap-2">
                        <svg className="animate-spin h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{t('portfolio.loadingFundList')}</span>
                      </div>
                    ) : fundListError ? (
                      <div className="w-full px-3 py-2 border border-red-300 dark:border-red-600 rounded-lg bg-red-50 dark:bg-red-900/20">
                        <p className="text-sm text-red-600 dark:text-red-400 font-medium">⚠️ {fundListError}</p>
                        <p className="text-xs text-red-500 dark:text-red-500 mt-1">
                          API: https://asset-api-three.vercel.app/api/funds
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            fundListLoadedRef.current = false;
                            setFundListError(null);
                            // Trigger useEffect by changing type and back
                            const currentType = formData.type;
                            setFormData({ ...formData, type: 'stock' });
                            setTimeout(() => {
                              setFormData({ ...formData, type: currentType });
                            }, 100);
                          }}
                          className="mt-2 text-xs text-red-600 dark:text-red-400 underline hover:text-red-800 dark:hover:text-red-300"
                        >
                          {t('portfolio.tryAgain')}
                        </button>
                      </div>
                    ) : fundList.length === 0 ? (
                      <div className="w-full px-3 py-2 border border-yellow-300 dark:border-yellow-600 rounded-lg bg-yellow-50 dark:bg-yellow-900/20">
                        <p className="text-sm text-yellow-600 dark:text-yellow-400">
                          ⚠️ {t('portfolio.fundListEmpty')}
                        </p>
                        <p className="text-xs text-yellow-500 dark:text-yellow-500 mt-1">
                          API: https://asset-api-three.vercel.app/api/funds
                        </p>
                      </div>
                    ) : (
                      <div className="relative">
                        <input
                          type="text"
                          value={fundSearchQuery}
                          onChange={(e) => {
                            setFundSearchQuery(e.target.value);
                            setShowFundSuggestions(true);
                          }}
                          onFocus={() => {
                            if (fundSuggestions.length > 0) {
                              setShowFundSuggestions(true);
                            }
                          }}
                          onBlur={() => {
                            // Delay hiding suggestions to allow click events
                            setTimeout(() => setShowFundSuggestions(false), 200);
                          }}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                          placeholder={t('portfolio.searchFundPlaceholder')}
                          required
                        />
                        {showFundSuggestions && fundSuggestions.length > 0 && (
                          <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg max-h-60 overflow-y-auto nice-scroll">
                            {fundSuggestions.map((fund) => (
                              <div
                                key={fund.fon_kodu}
                                onMouseDown={(e) => {
                                  // Prevent onBlur from firing before onClick
                                  e.preventDefault();
                                }}
                                onClick={async () => {
                                  console.log('🎯 Fund selected:', fund.fon_kodu);
                                  setShowFundSuggestions(false);
                                  
                                  // Update symbol and name immediately
                                  setFormData((prev) => ({
                                    ...prev,
                                    symbol: fund.fon_kodu,
                                    name: fund.fon_adi,
                                    purchaseCurrency: 'TRY', // Funds are always in TRY
                                  }));
                                  
                                  // Update search query to show selected fund
                                  setFundSearchQuery(`${fund.fon_kodu} - ${fund.fon_adi}`);
                                  
                                  // Fetch fund price
                                  try {
                                    console.log('📞 Fetching fund price for:', fund.fon_kodu);
                                    const priceData = await getFundPrice(fund.fon_kodu);
                                    console.log('📦 Fund price response:', priceData);
                                    if (priceData && priceData.son_fiyat) {
                                      console.log('✅ Fund price received:', priceData);
                                      setFormData((prev) => ({
                                        ...prev,
                                        symbol: fund.fon_kodu,
                                        name: fund.fon_adi,
                                        purchasePrice: priceData.son_fiyat.toFixed(4),
                                        purchaseCurrency: 'TRY',
                                      }));
                                      console.log('✅ Form updated with fund details:', {
                                        symbol: fund.fon_kodu,
                                        name: fund.fon_adi,
                                        price: priceData.son_fiyat,
                                        tarih: priceData.tarih,
                                      });
                                    } else {
                                      console.warn('⚠️ Fund price not available or invalid format');
                                      console.warn('⚠️ Price data:', priceData);
                                    }
                                  } catch (error) {
                                    console.error('❌ Error fetching fund price:', error);
                                  }
                                }}
                                className="px-4 py-2 hover:bg-blue-50 dark:hover:bg-gray-700 cursor-pointer border-b border-gray-200 dark:border-gray-700 last:border-b-0"
                              >
                                <div className="font-medium text-gray-900 dark:text-gray-100">
                                  {fund.fon_kodu}
                                </div>
                                <div className="text-sm text-gray-600 dark:text-gray-400">
                                  {fund.fon_adi}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                        {showFundSuggestions && fundSearchQuery && fundSuggestions.length === 0 && (
                          <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg p-4">
                            <div className="text-sm text-gray-500 dark:text-gray-400 text-center">
                              {t('portfolio.noFundResultsFound')}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : formData.type === 'crypto' ? (
                  // Crypto symbol dropdown
                  <div className="relative z-50">
                    {loadingCryptoList ? (
                      <div className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 flex items-center gap-2">
                        <svg className="animate-spin h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{t('portfolio.loadingCryptoList')}</span>
                      </div>
                    ) : cryptoListError ? (
                      <div className="w-full px-3 py-2 border border-red-300 dark:border-red-600 rounded-lg bg-red-50 dark:bg-red-900/20">
                        <p className="text-sm text-red-600 dark:text-red-400 font-medium">⚠️ {cryptoListError}</p>
                        <p className="text-xs text-red-500 dark:text-red-500 mt-1">
                          API: https://asset-api-three.vercel.app/api/crypto
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            cryptoListLoadedRef.current = false;
                            setCryptoListError(null);
                            const currentType = formData.type;
                            setFormData({ ...formData, type: 'stock' });
                            setTimeout(() => {
                              setFormData({ ...formData, type: currentType });
                            }, 100);
                          }}
                          className="mt-2 text-xs text-red-600 dark:text-red-400 underline hover:text-red-800 dark:hover:text-red-300"
                        >
                          {t('portfolio.tryAgain')}
                        </button>
                      </div>
                    ) : cryptoList.length === 0 ? (
                      <div className="w-full px-3 py-2 border border-yellow-300 dark:border-yellow-600 rounded-lg bg-yellow-50 dark:bg-yellow-900/20">
                        <p className="text-sm text-yellow-600 dark:text-yellow-400">
                          ⚠️ {t('portfolio.cryptoListEmpty')}
                        </p>
                        <p className="text-xs text-yellow-500 dark:text-yellow-500 mt-1">
                          API: https://asset-api-three.vercel.app/api/crypto
                        </p>
                      </div>
                    ) : (
                      <div className="relative">
                        <input
                          type="text"
                          value={cryptoSearchQuery}
                          onChange={(e) => {
                            setCryptoSearchQuery(e.target.value);
                            setShowCryptoSuggestions(true);
                          }}
                          onFocus={() => {
                            if (cryptoSuggestions.length > 0) {
                              setShowCryptoSuggestions(true);
                            }
                          }}
                          onBlur={() => {
                            setTimeout(() => setShowCryptoSuggestions(false), 200);
                          }}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                          placeholder={t('portfolio.searchCryptoPlaceholder')}
                          required
                        />
                        {showCryptoSuggestions && cryptoSuggestions.length > 0 && (
                          <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg max-h-60 overflow-y-auto nice-scroll">
                            {cryptoSuggestions.map((crypto) => (
                              <div
                                key={crypto.symbol}
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={async () => {
                                  console.log('🎯 Crypto selected:', crypto.symbol);
                                  setShowCryptoSuggestions(false);
                                  setFormData((prev) => ({
                                    ...prev,
                                    symbol: crypto.symbol,
                                    name: crypto.name,
                                    purchaseCurrency: 'USD', // Always USD for crypto
                                  }));
                                  setCryptoSearchQuery(`${crypto.symbol} - ${crypto.name}`);
                                  try {
                                    const priceData = await getCryptoPrice(crypto.symbol);
                                    const lastPrice = priceData?.last_price != null
                                      ? Number(priceData.last_price)
                                      : NaN;
                                    if (!Number.isNaN(lastPrice) && lastPrice > 0) {
                                      setFormData((prev) => ({
                                        ...prev,
                                        symbol: crypto.symbol,
                                        name: crypto.name,
                                        purchasePrice: lastPrice.toFixed(8),
                                        purchaseCurrency: 'USD', // Always USD for crypto
                                      }));
                                      console.log('✅ Crypto price applied to form:', lastPrice);
                                    } else {
                                      console.warn('⚠️ Crypto price unavailable for:', crypto.symbol, priceData);
                                    }
                                  } catch (error) {
                                    console.error('❌ Error fetching crypto price:', error);
                                  }
                                }}
                                className="px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer border-b border-gray-200 dark:border-gray-700 last:border-b-0"
                              >
                                <div className="flex items-center justify-between">
                                  <div>
                                    <div className="font-medium text-gray-900 dark:text-gray-100">{crypto.symbol}</div>
                                    <div className="text-sm text-gray-500 dark:text-gray-400">{crypto.name}</div>
                                  </div>
                                  <div className="text-xs text-gray-400 dark:text-gray-500">
                                    {crypto.base_asset}/{crypto.quote_asset}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                        {showCryptoSuggestions && cryptoSuggestions.length === 0 && cryptoSearchQuery && (
                          <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg p-4">
                            <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
                              {t('portfolio.noCryptoResultsFound')}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  // Other asset types
                  <input
                    type="text"
                    value={formData.symbol}
                    onChange={(e) =>
                      setFormData({ ...formData, symbol: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    placeholder="e.g., USD, GOLD"
                    required
                  />
                )}
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('portfolio.name')}
                </label>
                <input
                  type="text"
                  value={formData.name}
                  readOnly
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 cursor-not-allowed"
                />
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('portfolio.quantity')}
                </label>
                <FormNumberField
                  step="any"
                  min={0}
                  value={formData.quantity}
                  onChange={handleQuantityChange}
                  placeholder="0.00"
                  required
                  aria-label={t('portfolio.quantity')}
                />
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('portfolio.purchasePriceTry')}
                  {formData.type === 'stock' && !formData.purchasePrice && formData.symbol && (
                    <span className="ml-2 text-xs text-amber-600 dark:text-amber-400">
                      ({t('portfolio.priceNotFound')})
                    </span>
                  )}
                </label>
                <div className="price-row">
                  <FormNumberField
                    step={formData.type === 'crypto' ? 'any' : 0.0001}
                    min={0}
                    value={formData.purchasePrice}
                    onChange={(purchasePrice) =>
                      setFormData({ ...formData, purchasePrice })
                    }
                    warn={Boolean(formData.type === 'stock' && !formData.purchasePrice && formData.symbol)}
                    placeholder={
                      formData.type === 'stock' && !formData.purchasePrice && formData.symbol
                        ? t('portfolio.enterPriceManually')
                        : formData.type === 'crypto'
                          ? '0.00000000'
                          : '0.0000'
                    }
                    required
                    aria-label={t('portfolio.purchasePriceTry')}
                  />
                  <FormSelect
                    value={formData.purchaseCurrency}
                    onChange={(purchaseCurrency) =>
                      setFormData({ ...formData, purchaseCurrency })
                    }
                    options={currencyOptions}
                    className="form-select--compact"
                    required
                    aria-label={t('portfolio.purchaseCurrency') || 'Currency'}
                  />
                </div>
                {formData.type === 'stock' && !formData.purchasePrice && formData.symbol && (
                  <p className="mt-1 text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    {t('portfolio.priceNotFoundWarning')}
                  </p>
                )}
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('portfolio.purchaseDate')}
                </label>
                <FormDateField
                  value={formData.purchaseDate}
                  onChange={(purchaseDate) => setFormData({ ...formData, purchaseDate })}
                  required
                  locale={language === 'tr' ? 'tr-TR' : 'en-US'}
                />
              </div>

              <div className="flex gap-3 pt-4 asset-modal-actions">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    resetForm();
                  }}
                  className="flex-1 px-4 py-2.5 rounded-xl btn-ghost transition-colors"
                >
                  {t('portfolio.cancel')}
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2.5 rounded-xl btn-primary transition-all"
                >
                  {t('portfolio.addAsset')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Asset Modal */}
      {showEditModal && editingAsset && (
        <div className="fixed inset-0 asset-modal-backdrop flex items-center justify-center z-[9999] p-4" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}>
          <div className="asset-modal rounded-2xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto modal-content nice-scroll animate-slide-up" style={{ overflowX: 'visible', position: 'relative' }}>
            <div className="flex justify-between items-center mb-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-sky-600 dark:text-sky-400 mb-1">Portfolio</p>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
                  {t('portfolio.editAssetTitle')}
                </h2>
              </div>
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setEditingAsset(null);
                  resetForm();
                }}
                className="h-9 w-9 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-xl leading-none"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleUpdateAsset();
              }}
              className="space-y-5"
            >
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('portfolio.assetType')}
                </label>
                <FormSelect
                  value={formData.type}
                  onChange={handleAssetTypeChange}
                  options={assetTypeOptions}
                  placeholder="Varlık Tipi Seçin"
                  required
                  aria-label={t('portfolio.assetType')}
                />
              </div>

              <div className="relative mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('portfolio.symbol')}
                </label>
                {formData.type === 'gold' ? (
                  // Gold symbol dropdown
                  <div className="relative z-50">
                    {loadingGoldTypes ? (
                      <div className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 flex items-center gap-2">
                        <svg className="animate-spin h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{t('portfolio.loadingGoldTypes')}</span>
                      </div>
                    ) : (
                      <FormSelect
                        value={formData.symbol}
                        onChange={handleGoldSymbolChange}
                        options={goldTypes
                          .filter((goldType) => !isSilverGoldListItem(goldType))
                          .map((goldType) => ({
                          value: goldType.kod,
                          label: goldType.widgetAciklama,
                        }))}
                        placeholder={t('portfolio.selectGoldType')}
                        required
                        aria-label={t('portfolio.selectGoldType')}
                      />
                    )}
                  </div>
                ) : formData.type === 'currency' ? (
                  // Currency symbol dropdown
                  <div className="relative z-50">
                    {loadingCurrencyTypes ? (
                      <div className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 flex items-center gap-2">
                        <svg className="animate-spin h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{t('portfolio.loadingCurrencyTypes')}</span>
                      </div>
                    ) : (
                      <FormSelect
                        value={formData.symbol}
                        onChange={handleCurrencySymbolChange}
                        options={currencyTypes.map((currencyType) => ({
                          value: currencyType.kod,
                          label: currencyType.widgetAciklama,
                        }))}
                        placeholder={t('portfolio.selectCurrencyType')}
                        variant="panel"
                        panelRows={8}
                        required
                        aria-label={t('portfolio.selectCurrencyType')}
                      />
                    )}
                  </div>
                ) : formData.type === 'cash' ? (
                  // Cash symbol dropdown (USD, EUR, TRY)
                  <FormSelect
                    value={formData.symbol}
                    onChange={handleCashSymbolChange}
                    options={cashOptions}
                    placeholder={t('portfolio.selectCurrency')}
                    required
                    aria-label={t('portfolio.selectCurrency')}
                  />
                ) : formData.type === 'fund' ? (
                  // Fund symbol dropdown
                  <div className="relative z-50">
                    {loadingFundList ? (
                      <div className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 flex items-center gap-2">
                        <svg className="animate-spin h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{t('portfolio.loadingFundList')}</span>
                      </div>
                    ) : fundListError ? (
                      <div className="w-full px-3 py-2 border border-red-300 dark:border-red-600 rounded-lg bg-red-50 dark:bg-red-900/20">
                        <p className="text-sm text-red-600 dark:text-red-400 font-medium">⚠️ {fundListError}</p>
                        <p className="text-xs text-red-500 dark:text-red-500 mt-1">
                          API: https://asset-api-three.vercel.app/api/funds
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            fundListLoadedRef.current = false;
                            setFundListError(null);
                            // Trigger useEffect by changing type and back
                            const currentType = formData.type;
                            setFormData({ ...formData, type: 'stock' });
                            setTimeout(() => {
                              setFormData({ ...formData, type: currentType });
                            }, 100);
                          }}
                          className="mt-2 text-xs text-red-600 dark:text-red-400 underline hover:text-red-800 dark:hover:text-red-300"
                        >
                          {t('portfolio.tryAgain')}
                        </button>
                      </div>
                    ) : fundList.length === 0 ? (
                      <div className="w-full px-3 py-2 border border-yellow-300 dark:border-yellow-600 rounded-lg bg-yellow-50 dark:bg-yellow-900/20">
                        <p className="text-sm text-yellow-600 dark:text-yellow-400">
                          ⚠️ {t('portfolio.fundListEmpty')}
                        </p>
                        <p className="text-xs text-yellow-500 dark:text-yellow-500 mt-1">
                          API: https://asset-api-three.vercel.app/api/funds
                        </p>
                      </div>
                    ) : (
                      <div className="relative">
                        <input
                          type="text"
                          value={fundSearchQuery}
                          onChange={(e) => {
                            setFundSearchQuery(e.target.value);
                            setShowFundSuggestions(true);
                          }}
                          onFocus={() => {
                            if (fundSuggestions.length > 0) {
                              setShowFundSuggestions(true);
                            }
                          }}
                          onBlur={() => {
                            // Delay hiding suggestions to allow click events
                            setTimeout(() => setShowFundSuggestions(false), 200);
                          }}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                          placeholder={t('portfolio.searchFundPlaceholder')}
                          required
                        />
                        {showFundSuggestions && fundSuggestions.length > 0 && (
                          <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg max-h-60 overflow-y-auto nice-scroll">
                            {fundSuggestions.map((fund) => (
                              <div
                                key={fund.fon_kodu}
                                onMouseDown={(e) => {
                                  // Prevent onBlur from firing before onClick
                                  e.preventDefault();
                                }}
                                onClick={async () => {
                                  console.log('🎯 Fund selected (edit):', fund.fon_kodu);
                                  setShowFundSuggestions(false);
                                  
                                  // Update symbol and name immediately
                                  setFormData((prev) => ({
                                    ...prev,
                                    symbol: fund.fon_kodu,
                                    name: fund.fon_adi,
                                    purchaseCurrency: 'TRY', // Funds are always in TRY
                                  }));
                                  
                                  // Update search query to show selected fund
                                  setFundSearchQuery(`${fund.fon_kodu} - ${fund.fon_adi}`);
                                  
                                  // Fetch fund price
                                  try {
                                    console.log('📞 Fetching fund price for (edit):', fund.fon_kodu);
                                    const priceData = await getFundPrice(fund.fon_kodu);
                                    console.log('📦 Fund price response (edit):', priceData);
                                    if (priceData && priceData.son_fiyat) {
                                      console.log('✅ Fund price received (edit):', priceData);
                                      setFormData((prev) => ({
                                        ...prev,
                                        symbol: fund.fon_kodu,
                                        name: fund.fon_adi,
                                        purchasePrice: priceData.son_fiyat.toFixed(4),
                                        purchaseCurrency: 'TRY',
                                      }));
                                      console.log('✅ Form updated with fund details (edit):', {
                                        symbol: fund.fon_kodu,
                                        name: fund.fon_adi,
                                        price: priceData.son_fiyat,
                                        tarih: priceData.tarih,
                                      });
                                    } else {
                                      console.warn('⚠️ Fund price not available or invalid format (edit)');
                                      console.warn('⚠️ Price data:', priceData);
                                    }
                                  } catch (error) {
                                    console.error('❌ Error fetching fund price (edit):', error);
                                  }
                                }}
                                className="px-4 py-2 hover:bg-blue-50 dark:hover:bg-gray-700 cursor-pointer border-b border-gray-200 dark:border-gray-700 last:border-b-0"
                              >
                                <div className="font-medium text-gray-900 dark:text-gray-100">
                                  {fund.fon_kodu}
                                </div>
                                <div className="text-sm text-gray-600 dark:text-gray-400">
                                  {fund.fon_adi}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                        {showFundSuggestions && fundSearchQuery && fundSuggestions.length === 0 && (
                          <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg p-4">
                            <div className="text-sm text-gray-500 dark:text-gray-400 text-center">
                              {t('portfolio.noFundResultsFound')}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <input
                    type="text"
                    value={formData.symbol}
                    onChange={(e) =>
                      setFormData({ ...formData, symbol: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    placeholder="e.g., AAPL, USD, GOLD"
                    required
                  />
                )}
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('portfolio.name')}
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                  placeholder="e.g., Apple Inc., US Dollar"
                  required
                />
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('portfolio.quantity')}
                </label>
                <FormNumberField
                  step="any"
                  min={0}
                  value={formData.quantity}
                  onChange={handleQuantityChange}
                  placeholder="0.00"
                  required
                  aria-label={t('portfolio.quantity')}
                />
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('portfolio.purchasePriceTry')}
                </label>
                <div className="price-row">
                  <FormNumberField
                    step={formData.type === 'crypto' ? 'any' : 0.0001}
                    min={0}
                    value={formData.purchasePrice}
                    onChange={(purchasePrice) =>
                      setFormData({ ...formData, purchasePrice })
                    }
                    placeholder={formData.type === 'crypto' ? '0.00000000' : '0.0000'}
                    required
                    aria-label={t('portfolio.purchasePriceTry')}
                  />
                  <FormSelect
                    value={formData.purchaseCurrency}
                    onChange={(purchaseCurrency) =>
                      setFormData({ ...formData, purchaseCurrency })
                    }
                    options={currencyOptions}
                    className="form-select--compact"
                    required
                    aria-label={t('portfolio.purchaseCurrency') || 'Currency'}
                  />
                </div>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('portfolio.purchaseDate')}
                </label>
                <FormDateField
                  value={formData.purchaseDate}
                  onChange={(purchaseDate) => setFormData({ ...formData, purchaseDate })}
                  required
                  locale={language === 'tr' ? 'tr-TR' : 'en-US'}
                />
              </div>

              <div className="flex gap-3 pt-4 asset-modal-actions">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false);
                    setEditingAsset(null);
                    resetForm();
                  }}
                  className="flex-1 px-4 py-2.5 rounded-xl btn-ghost transition-colors"
                >
                  {t('portfolio.cancel')}
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2.5 rounded-xl btn-primary transition-all"
                >
                  {t('portfolio.updateAsset')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cloud pull prompt (merge missing assets from Firebase) */}
      {showCloudPullModal && pendingCloudAssets && (
        <div className="fixed inset-0 asset-modal-backdrop flex items-center justify-center z-[9999] p-4">
          <div className="asset-modal rounded-2xl p-6 max-w-md w-full animate-slide-up">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50 mb-2">
              {t('portfolio.cloudPullTitle')}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-2">
              {t('portfolio.cloudPullDesc')}
            </p>
            <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300 mb-5">
              {t('portfolio.cloudPullNewCount').replace('{count}', String(pendingCloudNewCount))}
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={acceptCloudPull}
                disabled={pullingCloudAssets}
                className="flex-1 px-4 py-2.5 rounded-xl bg-emerald-600 text-white font-medium hover:bg-emerald-700 transition-colors disabled:opacity-60"
              >
                {pullingCloudAssets ? t('portfolio.syncing') : t('portfolio.cloudPullConfirm')}
              </button>
              <button
                type="button"
                onClick={declineCloudPull}
                disabled={pullingCloudAssets}
                className="flex-1 px-4 py-2.5 rounded-xl btn-ghost transition-colors"
              >
                {t('portfolio.cloudPullDecline')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Import Mode Modal */}
      {showImportModal && pendingImportAssets && (
        <div className="fixed inset-0 asset-modal-backdrop flex items-center justify-center z-[9999] p-4">
          <div className="asset-modal rounded-2xl p-6 max-w-md w-full animate-slide-up">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50 mb-2">
              {t('portfolio.importModeTitle')}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-2">
              {t('portfolio.importModeDesc')}
            </p>
            <p className="text-sm font-medium text-sky-700 dark:text-sky-300 mb-5">
              {pendingImportAssets.length} {t('portfolio.assets').toLowerCase()}
            </p>
            <div className="space-y-3 mb-5">
              <button
                type="button"
                onClick={() => applyImportedAssets('replace')}
                className="w-full text-left rounded-xl border border-sky-200 dark:border-slate-600 bg-sky-50/80 dark:bg-slate-800/80 px-4 py-3 hover:border-sky-400 transition-colors"
              >
                <div className="font-semibold text-slate-900 dark:text-white">
                  {t('portfolio.importReplace')}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {t('portfolio.importReplaceConfirm')}
                </div>
              </button>
              <button
                type="button"
                onClick={() => applyImportedAssets('merge')}
                className="w-full text-left rounded-xl border border-slate-200 dark:border-slate-600 bg-white/70 dark:bg-slate-900/50 px-4 py-3 hover:border-amber-400 transition-colors"
              >
                <div className="font-semibold text-slate-900 dark:text-white">
                  {t('portfolio.importMerge')}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {t('portfolio.importMergeConfirm')}
                </div>
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowImportModal(false);
                setPendingImportAssets(null);
              }}
              className="w-full px-4 py-2.5 rounded-xl btn-ghost transition-colors"
            >
              {t('portfolio.cancel')}
            </button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && assetToDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[9999] p-4" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 max-w-md w-full shadow-2xl" style={{ position: 'relative' }}>
            <div className="flex items-center justify-center w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 dark:bg-red-900/30">
              <svg
                className="w-8 h-8 text-red-600 dark:text-red-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 text-center mb-2">
              {t('portfolio.deleteConfirmTitle') || 'Varlığı Sil'}
            </h2>
            <p className="text-gray-600 dark:text-gray-400 text-center mb-6">
              {t('portfolio.deleteConfirm') || 'Bu varlığı silmek istediğinizden emin misiniz?'}
            </p>
            {assetToDelete && (
              <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 mb-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-gray-100">
                      {assetToDelete.name}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {assetToDelete.symbol} • {getAssetTypeLabel(assetToDelete.type)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {formatCurrency(assetToDelete.currentValueInTRY, 'TRY')}
                    </p>
                    <p className={`text-sm font-medium ${
                      assetToDelete.gain >= 0 
                        ? 'text-green-600 dark:text-green-400' 
                        : 'text-red-600 dark:text-red-400'
                    }`}>
                      {assetToDelete.gain >= 0 ? '+' : ''}
                      {formatCurrency(assetToDelete.gainInTRY, 'TRY')} ({assetToDelete.gainPercent >= 0 ? '+' : ''}{assetToDelete.gainPercent.toFixed(2)}%)
                    </p>
                  </div>
                </div>
              </div>
            )}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  setAssetToDelete(null);
                }}
                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors font-medium"
              >
                {t('portfolio.cancel') || 'İptal'}
              </button>
              <button
                type="button"
                onClick={confirmDeleteAsset}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
              >
                {t('portfolio.delete') || 'Sil'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
