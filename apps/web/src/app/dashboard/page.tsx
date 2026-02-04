'use client';

import { useState, useEffect, useCallback } from 'react';
import { useI18n } from '@/lib/i18n';
import { useCurrency } from '@/lib/currency';
import { Navigation } from '@/components/Navigation';
import { getAllExchangeRates, getExchangeRate } from '@/lib/exchange-rates';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, Cell, Rectangle, PieChart, Pie, Cell as PieCell } from 'recharts';

interface Asset {
  id: string;
  type: string;
  symbol: string;
  name: string;
  quantity: number;
  purchasePrice: number;
  purchaseCurrency: string;
  purchaseDate: string;
  currentPrice: number;
  currentCurrency: string;
  currentValue: number;
  currentValueInTRY: number;
  gain: number;
  gainPercent: number;
  gainInTRY: number;
}

export default function DashboardPage() {
  const { t, language } = useI18n();
  const { currency: selectedCurrency } = useCurrency();
  const [totalValue, setTotalValue] = useState(0);
  const [totalPurchaseValue, setTotalPurchaseValue] = useState(0);
  const [totalGainPercent, setTotalGainPercent] = useState(0);
  const [dailyChange, setDailyChange] = useState(0);
  const [dailyChangePercent, setDailyChangePercent] = useState(0);
  const [weeklyChange, setWeeklyChange] = useState(0);
  const [weeklyChangePercent, setWeeklyChangePercent] = useState(0);
  const [monthlyChange, setMonthlyChange] = useState(0);
  const [monthlyChangePercent, setMonthlyChangePercent] = useState(0);
  const [yearlyChange, setYearlyChange] = useState(0);
  const [yearlyChangePercent, setYearlyChangePercent] = useState(0);
  const [assetBreakdown, setAssetBreakdown] = useState<Record<string, { value: number; percent: number }>>({});
  const [chartData, setChartData] = useState<Array<{ name: string; [key: string]: string | number }>>([]);
  const [returnChartData, setReturnChartData] = useState<Array<{ name: string; type: string; return: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [exchangeRates, setExchangeRates] = useState<Map<string, number>>(new Map());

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

  // Convert to TRY - using ref to avoid dependency issues
  const convertToTRY = useCallback(async (amount: number, fromCurrency: string, rates: Map<string, number>): Promise<number> => {
    if (fromCurrency === 'TRY') {
      return amount;
    }

    const rateKey = `${fromCurrency}_TRY`;
    const cachedRate = rates.get(rateKey);
    if (cachedRate) {
      return amount * cachedRate;
    }

    try {
      const rate = await getExchangeRate(fromCurrency, 'TRY');
      if (rate) {
        const newRates = new Map(rates);
        newRates.set(rateKey, rate);
        setExchangeRates(newRates);
        return amount * rate;
      }
    } catch (error) {
      console.error(`Error converting ${fromCurrency} to TRY:`, error);
    }

    return amount;
  }, []);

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

  const formatCurrency = (value: number, currency: string = 'TRY') => {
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
  };

  // Calculate date-based changes
  const calculateDateBasedChanges = async (
    assets: Asset[], 
    rates: Map<string, number>,
    preCalculatedValues?: Array<{ asset: Asset; currentValueTRY: number; purchaseValueTRY: number }>
  ) => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    today.setHours(0, 0, 0, 0);
    
    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 7);
    
    // Start of current month
    const monthStart = new Date(today);
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    
    // Start of current year (January 1st)
    const yearStart = new Date(today);
    yearStart.setMonth(0, 1);
    yearStart.setHours(0, 0, 0, 0);

    console.log('📅 Date ranges:', {
      today: today.toISOString().split('T')[0],
      weekAgo: weekAgo.toISOString().split('T')[0],
      monthStart: monthStart.toISOString().split('T')[0],
      yearStart: yearStart.toISOString().split('T')[0],
    });

    // Use pre-calculated values if provided, otherwise calculate
    // This ensures consistency between total portfolio calculation and date-based calculations
    const assetCalculations = preCalculatedValues 
      ? preCalculatedValues.map(({ asset, currentValueTRY, purchaseValueTRY }) => ({
          asset,
          currentValueTRY,
          purchaseValueTRY,
          purchaseDate: new Date(asset.purchaseDate)
        }))
      : await Promise.all(assets.map(async (asset) => {
          const currentValueTRY = asset.currentValueInTRY || await convertToTRY(asset.currentValue, asset.currentCurrency || asset.purchaseCurrency, rates);
          const purchaseValueTRY = asset.purchaseCurrency === 'TRY' 
            ? asset.quantity * asset.purchasePrice
            : await convertToTRY(asset.quantity * asset.purchasePrice, asset.purchaseCurrency, rates);
          return {
            asset,
            currentValueTRY,
            purchaseValueTRY,
            purchaseDate: new Date(asset.purchaseDate)
          };
        }));
    
    // Calculate total for all assets (for comparison with yearly if all assets are from this year)
    const totalAllAssets = assetCalculations.reduce((sum, { currentValueTRY }) => sum + currentValueTRY, 0);
    const totalPurchaseAllAssets = assetCalculations.reduce((sum, { purchaseValueTRY }) => sum + purchaseValueTRY, 0);

    // Helper function to calculate change for assets in a date range
    // Aynı mantıkla: (toplam kar / toplam alış * 100)
    // TÜM varlıklar dahil edilir: TRY, USD, EUR, altın, hisse senedi, nakit (CASH) - sadece alış tarihi kontrol edilir
    const calculateChangeForRange = (startDate: Date, endDate: Date, rangeName: string) => {
      let total = 0;
      let totalPurchase = 0;
      let assetCount = 0;
      const includedAssets: Array<{ name: string; type: string; currency: string; value: number; purchase: number }> = [];

      for (const { asset, currentValueTRY, purchaseValueTRY, purchaseDate } of assetCalculations) {
        const purchaseDateNormalized = new Date(purchaseDate);
        purchaseDateNormalized.setHours(0, 0, 0, 0);
        
        // Only include assets purchased within the date range
        // TÜM varlıklar dahil: TRY, yabancı para, altın, hisse senedi, nakit - sadece tarih kontrolü
        if (purchaseDateNormalized >= startDate && purchaseDateNormalized <= endDate) {
          assetCount++;
          total += currentValueTRY;
          totalPurchase += purchaseValueTRY;
          includedAssets.push({
            name: asset.name,
            type: asset.type,
            currency: asset.purchaseCurrency,
            value: currentValueTRY,
            purchase: purchaseValueTRY
          });
        }
      }

      const change = total - totalPurchase;
      const changePercent = totalPurchase > 0 ? (change / totalPurchase) * 100 : 0;
      
      console.log(`📊 ${rangeName}:`, {
        assetCount,
        total: total.toFixed(2),
        totalPurchase: totalPurchase.toFixed(2),
        change: change.toFixed(2),
        changePercent: changePercent.toFixed(2) + '%',
        dateRange: `${startDate.toISOString().split('T')[0]} to ${endDate.toISOString().split('T')[0]}`,
        includedAssets: includedAssets.map(a => ({
          name: a.name,
          type: a.type,
          currency: a.currency,
          value: a.value.toFixed(2),
          purchase: a.purchase.toFixed(2)
        }))
      });
      
      return { change, changePercent };
    };
    
    // Log all asset purchase dates for debugging
    console.log('📋 All assets purchase dates:', assets.map(a => ({
      name: a.name,
      purchaseDate: a.purchaseDate,
      year: new Date(a.purchaseDate).getFullYear()
    })));

    // Calculate daily change (today only)
    const dailyResult = calculateChangeForRange(today, today, 'Daily');
    setDailyChange(dailyResult.change);
    setDailyChangePercent(dailyResult.changePercent);

    // Calculate weekly change (last 7 days)
    const weeklyResult = calculateChangeForRange(weekAgo, today, 'Weekly');
    setWeeklyChange(weeklyResult.change);
    setWeeklyChangePercent(weeklyResult.changePercent);

    // Calculate monthly change (this month)
    const monthlyResult = calculateChangeForRange(monthStart, today, 'Monthly');
    setMonthlyChange(monthlyResult.change);
    setMonthlyChangePercent(monthlyResult.changePercent);

    // Calculate yearly change (this year)
    const yearlyResult = calculateChangeForRange(yearStart, today, 'Yearly');
    setYearlyChange(yearlyResult.change);
    setYearlyChangePercent(yearlyResult.changePercent);
    
    // Debug: If all assets are from this year, yearly should match total
    const allAssetsThisYear = assetCalculations.every(({ purchaseDate }) => {
      const pd = new Date(purchaseDate);
      pd.setHours(0, 0, 0, 0);
      return pd >= yearStart && pd <= today;
    });
    
    if (allAssetsThisYear) {
      const totalYearlyGainPercent = totalPurchaseAllAssets > 0 ? ((totalAllAssets - totalPurchaseAllAssets) / totalPurchaseAllAssets * 100) : 0;
      
      console.log('✅ All assets are from this year - comparing calculations:', {
        yearlyFromFunction: yearlyResult.changePercent.toFixed(2) + '%',
        yearlyFromTotal: totalYearlyGainPercent.toFixed(2) + '%',
        difference: Math.abs(yearlyResult.changePercent - totalYearlyGainPercent).toFixed(2) + '%',
        match: Math.abs(yearlyResult.changePercent - totalYearlyGainPercent) < 0.01,
        totalAllAssets: totalAllAssets.toFixed(2),
        totalPurchaseAllAssets: totalPurchaseAllAssets.toFixed(2)
      });
    } else {
      // Log which assets are from this year vs not
      const assetsThisYear = assetCalculations.filter(({ purchaseDate }) => {
        const pd = new Date(purchaseDate);
        pd.setHours(0, 0, 0, 0);
        return pd >= yearStart && pd <= today;
      });
      
      console.log('📊 Asset distribution:', {
        totalAssets: assetCalculations.length,
        assetsThisYear: assetsThisYear.length,
        assetsNotThisYear: assetCalculations.length - assetsThisYear.length,
        yearlyValue: assetsThisYear.reduce((sum, { currentValueTRY }) => sum + currentValueTRY, 0).toFixed(2),
        yearlyPurchase: assetsThisYear.reduce((sum, { purchaseValueTRY }) => sum + purchaseValueTRY, 0).toFixed(2),
        totalValue: totalAllAssets.toFixed(2),
        totalPurchase: totalPurchaseAllAssets.toFixed(2)
      });
    }
  };

  // Calculate asset breakdown
  const calculateAssetBreakdown = useCallback((assets: Asset[]) => {
    const breakdown: Record<string, { value: number; percent: number; totalPurchase: number; totalGain: number }> = {};
    const total = assets.reduce((sum, asset) => sum + (asset.currentValueInTRY || 0), 0);

    assets.forEach(asset => {
      if (!breakdown[asset.type]) {
        breakdown[asset.type] = { value: 0, percent: 0, totalPurchase: 0, totalGain: 0 };
      }
      breakdown[asset.type].value += asset.currentValueInTRY || 0;
      
      // Calculate purchase value in TRY
      const purchaseValueTRY = asset.purchaseCurrency === 'TRY' 
        ? asset.quantity * asset.purchasePrice
        : asset.currentValueInTRY - asset.gainInTRY;
      breakdown[asset.type].totalPurchase += purchaseValueTRY;
      breakdown[asset.type].totalGain += asset.gainInTRY || 0;
    });

    Object.keys(breakdown).forEach(type => {
      breakdown[type].percent = total > 0 ? (breakdown[type].value / total) * 100 : 0;
    });

    setAssetBreakdown(breakdown);
    
    // Prepare chart data - show gain/loss (kar/zarar) for each asset type over 7 days
    // In a real app, you'd have historical snapshots
    const chartDataPoints: Array<{ name: string; [key: string]: string | number }> = [];
    const assetTypes = Object.keys(breakdown);
    
    // Generate 7 days of data showing gain/loss for each asset type
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dayName = date.toLocaleDateString('tr-TR', { weekday: 'short' });
      
      const dataPoint: { name: string; [key: string]: string | number } = { name: dayName };
      
      assetTypes.forEach(type => {
        // Show gain/loss (kar/zarar) instead of total value
        // gain = currentValue - purchaseValue
        const typeData = breakdown[type];
        const gainLoss = typeData.totalGain; // This is already in TRY
        dataPoint[type] = gainLoss;
      });
      
      chartDataPoints.push(dataPoint);
    }
    
    setChartData(chartDataPoints);
    
    // Prepare return chart data - calculate return percentage for each asset type
    const returnDataPoints: Array<{ name: string; type: string; return: number }> = [];
    assetTypes.forEach(type => {
      const typeData = breakdown[type];
      const returnPercent = typeData.totalPurchase > 0 
        ? (typeData.totalGain / typeData.totalPurchase) * 100 
        : 0;
      
      returnDataPoints.push({
        name: t(`assetType.${type}`) || type,
        type: type, // Store the asset type for translation
        return: returnPercent
      });
    });
    
    setReturnChartData(returnDataPoints);
  }, [t, language]);
  
  // Recalculate chart data when language changes
  useEffect(() => {
    const assets = loadAssetsFromStorage();
    if (assets.length > 0) {
      calculateAssetBreakdown(assets);
    } else {
      // Reset chart data if no assets
      setChartData([]);
      setReturnChartData([]);
      setAssetBreakdown({});
    }
  }, [language, calculateAssetBreakdown]); // Recalculate when language changes

  // Function to load and calculate data
  const loadData = useCallback(async () => {
    setLoading(true);
    
    // Load exchange rates
    let rates = new Map<string, number>();
    try {
      rates = await getAllExchangeRates('TRY');
      setExchangeRates(rates);
    } catch (error) {
      console.error('Error loading exchange rates:', error);
    }

    // Load assets from localStorage
    const assets = loadAssetsFromStorage();
    
    if (assets.length > 0) {
      // Calculate total value in TRY
      let total = 0;
      let totalPurchase = 0;

      // Pre-calculate all asset values and purchase values for consistency
      const assetCalculations = await Promise.all(assets.map(async (asset) => {
        const currentValueTRY = asset.currentValueInTRY || await convertToTRY(asset.currentValue, asset.currentCurrency || asset.purchaseCurrency, rates);
        const purchaseValueTRY = asset.purchaseCurrency === 'TRY' 
          ? asset.quantity * asset.purchasePrice
          : await convertToTRY(asset.quantity * asset.purchasePrice, asset.purchaseCurrency, rates);
        return {
          asset,
          currentValueTRY,
          purchaseValueTRY
        };
      }));

      for (const { currentValueTRY, purchaseValueTRY } of assetCalculations) {
        total += currentValueTRY;
        totalPurchase += purchaseValueTRY;
      }

      setTotalValue(total);
      setTotalPurchaseValue(totalPurchase);
      
      // Calculate total gain percentage using simple calculation
      // (toplam kar / toplam alış * 100) - Bu doğru hesaplama
      const totalGain = total - totalPurchase;
      const totalGainPercentValue = totalPurchase > 0 ? (totalGain / totalPurchase) * 100 : 0;
      setTotalGainPercent(totalGainPercentValue);
      
      console.log('📊 Total Portfolio:', {
        totalValue: total.toFixed(2),
        totalPurchaseValue: totalPurchase.toFixed(2),
        totalGain: totalGain.toFixed(2),
        totalGainPercent: totalGainPercentValue.toFixed(2) + '%',
        assetCount: assets.length
      });
      
      // Calculate date-based changes using the same pre-calculated values
      await calculateDateBasedChanges(assets, rates, assetCalculations);
      
      // Calculate asset breakdown
      calculateAssetBreakdown(assets);
    } else {
      // No assets, set defaults
      setTotalValue(0);
      setTotalPurchaseValue(0);
      setTotalGainPercent(0);
      setDailyChange(0);
      setDailyChangePercent(0);
      setWeeklyChange(0);
      setWeeklyChangePercent(0);
      setMonthlyChange(0);
      setMonthlyChangePercent(0);
      setYearlyChange(0);
      setYearlyChangePercent(0);
    }
    
    setLoading(false);
  }, [convertToTRY, calculateAssetBreakdown]);

  // Load data on mount
  useEffect(() => {
    loadData();
  }, [loadData]);

  // Listen for storage changes (when assets are updated in portfolio page)
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'portfolio_assets') {
        console.log('🔄 Assets updated in localStorage, recalculating dashboard...');
        loadData();
      }
    };

    // Listen for storage events from other tabs/windows
    window.addEventListener('storage', handleStorageChange);

    // Also listen for custom events (for same-tab updates)
    const handleCustomStorageChange = () => {
      console.log('🔄 Assets updated (custom event), recalculating dashboard...');
      loadData();
    };
    window.addEventListener('portfolio_assets_updated', handleCustomStorageChange);

    // Poll for changes every 2 seconds (fallback for same-tab updates)
    const interval = setInterval(() => {
      const currentAssets = loadAssetsFromStorage();
      const currentAssetsString = JSON.stringify(currentAssets);
      const lastAssetsString = sessionStorage.getItem('last_assets_string');
      
      if (currentAssetsString !== lastAssetsString) {
        sessionStorage.setItem('last_assets_string', currentAssetsString);
        console.log('🔄 Assets changed, recalculating dashboard...');
        loadData();
      }
    }, 2000);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('portfolio_assets_updated', handleCustomStorageChange);
      clearInterval(interval);
    };
  }, [loadData]);

  const totalGain = totalValue - totalPurchaseValue;
  const isPositive = totalGain >= 0;


  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
      <Navigation />
      <div className="max-w-7xl mx-auto p-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100" suppressHydrationWarning>
            {t('dashboard.title')}
          </h1>
        </div>

        {/* Hero Section - Total Portfolio Value */}
        <div className="bg-gradient-to-br from-blue-50 to-white dark:from-gray-800 dark:to-gray-700 rounded-xl p-8 mb-8 shadow-sm">
          <div className="mb-4">
            <h2 className="text-sm font-medium text-gray-600 dark:text-gray-300 mb-2">
              {t('dashboard.totalPortfolioValue')}
            </h2>
            <div className="text-6xl font-bold font-mono text-gray-900 dark:text-gray-100">
              {loading ? (
                <span className="text-2xl">Yükleniyor...</span>
              ) : (
                formatCurrency(totalValue, 'TRY')
              )}
            </div>
          </div>
          <div
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium ${
              isPositive
                ? 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                : 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400'
            }`}
          >
            <span className="text-lg">{isPositive ? '↗' : '↘'}</span>
            <span>
              {isPositive ? '+' : ''}
              {formatCurrency(Math.abs(totalGain), 'TRY').replace(/[^\d,.-]/g, '')}
            </span>
            <span className="opacity-80">
              ({isPositive ? '+' : ''}
              {totalGainPercent.toFixed(2)}%)
            </span>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
            <div className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">
              {t('dashboard.today')}
            </div>
            <div className={`text-2xl font-bold ${dailyChangePercent >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
              {dailyChangePercent >= 0 ? '+' : ''}{dailyChangePercent.toFixed(2)}%
            </div>
            <div className={`text-sm mt-1 ${dailyChangePercent >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
              {dailyChangePercent >= 0 ? '↗' : '↘'}
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
            <div className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">
              {t('dashboard.thisWeek')}
            </div>
            <div className={`text-2xl font-bold ${weeklyChangePercent >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
              {weeklyChangePercent >= 0 ? '+' : ''}{weeklyChangePercent.toFixed(2)}%
            </div>
            <div className={`text-sm mt-1 ${weeklyChangePercent >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
              {weeklyChangePercent >= 0 ? '↗' : '↘'}
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
            <div className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">
              {t('dashboard.thisMonth')}
            </div>
            <div className={`text-2xl font-bold ${monthlyChangePercent >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
              {monthlyChangePercent >= 0 ? '+' : ''}{monthlyChangePercent.toFixed(2)}%
            </div>
            <div className={`text-sm mt-1 ${monthlyChangePercent >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
              {monthlyChangePercent >= 0 ? '↗' : '↘'}
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
            <div className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">
              {t('dashboard.thisYear')}
            </div>
            <div className={`text-2xl font-bold ${yearlyChangePercent >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
              {yearlyChangePercent >= 0 ? '+' : ''}{yearlyChangePercent.toFixed(2)}%
            </div>
            <div className={`text-sm mt-1 ${yearlyChangePercent >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
              {yearlyChangePercent >= 0 ? '↗' : '↘'}
            </div>
          </div>
        </div>

        {/* Asset Breakdown */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm mb-8">
          <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-gray-100">
            {t('dashboard.assetBreakdown')}
          </h2>
          {loading ? (
            <div className="text-center text-gray-500 dark:text-gray-400">Yükleniyor...</div>
          ) : Object.keys(assetBreakdown).length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Object.entries(assetBreakdown).map(([type, data]) => (
                <div key={type} className="text-center">
                  <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                    {t(`assetType.${type}`) || type}
                  </div>
                  <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    {data.percent.toFixed(1)}%
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {formatCurrency(data.value, 'TRY')}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-gray-500 dark:text-gray-400">
              Henüz varlık eklenmemiş
            </div>
          )}
        </div>

        {/* Asset Type Distribution Pie Chart */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm mb-8">
          <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-gray-100">
            {t('dashboard.assetDistribution')}
          </h2>
          {loading ? (
            <div className="h-64 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center text-gray-400 dark:text-gray-500">
              {t('common.loading')}
            </div>
          ) : Object.keys(assetBreakdown).length > 0 ? (
            <div className="h-96">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={Object.keys(assetBreakdown).map(type => ({
                      name: t(`assetType.${type}`) || type,
                      value: assetBreakdown[type].value,
                    }))}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={(props) => {
                      const percent = props.percent ?? 0;
                      return `${props.name}: ${(percent * 100).toFixed(1)}%`;
                    }}
                    outerRadius={120}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {Object.keys(assetBreakdown).map((type, index) => {
                      const colors: Record<string, string> = {
                        stock: '#3b82f6',      // Mavi
                        gold: '#f59e0b',       // Altın sarısı
                        silver: '#6366f1',     // İndigo (gümüş için)
                        currency: '#06b6d4',   // Cyan (döviz için)
                        cash: '#a855f7',       // Mor
                        fund: '#f97316',       // Turuncu (fon için)
                        crypto: '#f97316'      // Turuncu (kripto için)
                      };
                      return (
                        <PieCell 
                          key={`cell-${type}`} 
                          fill={colors[type] || '#6b7280'} 
                        />
                      );
                    })}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#1f2937', 
                      border: '1px solid #374151',
                      borderRadius: '8px',
                      color: '#f3f4f6'
                    }}
                    formatter={(value) => [
                      formatCurrency(Number(value), 'TRY'),
                      t('dashboard.value')
                    ]}                    
                  />
                  <Legend 
                    wrapperStyle={{ color: '#9ca3af' }}
                    formatter={(value) => value}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center text-gray-400 dark:text-gray-500">
              {t('dashboard.chartPlaceholder')}
            </div>
          )}
        </div>

        {/* Return Comparison Chart */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm mb-8">
          <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-gray-100">
            {t('dashboard.returnComparison')}
          </h2>
          {loading ? (
            <div className="h-64 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center text-gray-400 dark:text-gray-500">
              {t('common.loading')}
            </div>
          ) : returnChartData.length > 0 ? (
            <div className="h-64 return-chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart 
                  data={returnChartData} 
                  margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" className="dark:stroke-gray-600" />
                  <XAxis 
                    dataKey="type" 
                    stroke="#9ca3af"
                    className="dark:stroke-gray-400"
                    tick={{ fill: '#9ca3af' }}
                    tickFormatter={(value) => t(`assetType.${value}`) || value}
                  />
                  <YAxis 
                    stroke="#9ca3af"
                    className="dark:stroke-gray-400"
                    tick={{ fill: '#9ca3af' }}
                    tickFormatter={(value) => `${value.toFixed(1)}%`}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'rgba(31, 41, 55, 0.95)', 
                      border: '2px solid #6366f1',
                      borderRadius: '8px',
                      color: '#ffffff',
                      fontSize: '14px',
                      fontWeight: '500',
                      padding: '12px 16px',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.3), 0 2px 4px -1px rgba(0, 0, 0, 0.2)'
                    }}
                    itemStyle={{
                      color: '#ffffff',
                      fontSize: '14px',
                      fontWeight: '600'
                    }}
                    labelStyle={{
                      color: '#ffffff',
                      fontSize: '14px',
                      fontWeight: '700',
                      marginBottom: '4px'
                    }}
                    formatter={(value) => {
                      const num = Number(value ?? 0);
                      return [
                        `${num >= 0 ? '+' : ''}${num.toFixed(2)}%`,
                        t('common.return'),
                      ];
                    }}
                    
                    labelFormatter={(label, payload) => {
                      if (payload && payload[0] && payload[0].payload && payload[0].payload.type) {
                        return t(`assetType.${payload[0].payload.type}`);
                      }
                      return label;
                    }}
                  />
                  <Bar 
                    dataKey="return" 
                    radius={[8, 8, 0, 0]}
                  >
                    {returnChartData.map((entry, index) => {
                      // Varlık tipine göre renk belirleme
                      const assetTypeColors: Record<string, string> = {
                        stock: '#3b82f6',      // Mavi
                        gold: '#f59e0b',       // Altın sarısı
                        silver: '#6366f1',     // İndigo
                        currency: '#06b6d4',   // Cyan
                        cash: '#a855f7',       // Mor
                        fund: '#f97316'        // Turuncu
                      };
                      
                      // Varlık tipine göre renk, yoksa varsayılan renk
                      const baseColor = assetTypeColors[entry.type.toLowerCase()] || '#6b7280';
                      
                      // Eğer zarar varsa rengi koyulaştır
                      const fillColor = entry.return >= 0 ? baseColor : '#ef4444';
                      
                      return (
                        <Cell 
                          key={`cell-${index}`}
                          fill={fillColor}
                        />
                      );
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center text-gray-400 dark:text-gray-500">
              {t('dashboard.chartPlaceholder')}
            </div>
          )}
        </div>

        {/* AI Insights Preview */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm mb-8">
          <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-gray-100">
            {t('dashboard.aiInsights')}
          </h2>
          <div className="border-l-4 border-blue-500 bg-blue-50 dark:bg-blue-900/30 p-4 rounded-r-lg">
            <div className="flex items-start gap-3">
              <span className="text-2xl">💡</span>
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-1">
                  {t('dashboard.goldOffsetsCurrency')}
                </h3>
                <p className="text-gray-700 dark:text-gray-300 text-sm">
                  {t('dashboard.goldOffsetsCurrencyDesc')}
                </p>
                <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                  {t('dashboard.confidence')}: 85%
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
