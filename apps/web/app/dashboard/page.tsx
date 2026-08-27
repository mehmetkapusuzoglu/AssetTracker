'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useI18n } from '@/lib/i18n';
import { useCurrency } from '@/lib/currency';
import { Navigation } from '@/components/Navigation';
import { getAllExchangeRates, getExchangeRate } from '@/lib/exchange-rates';
import { PortfolioHero } from './components/PortfolioHero';
import { StatStrip } from './components/StatStrip';
import { OverviewCharts } from './components/OverviewCharts';
import { ComparisonHub } from './components/ComparisonHub';
import {
  Asset,
  AssetCalc,
  WhatIfScenario,
  RankedAsset,
  TypeDuel,
  CostVsCurrentRow,
  ConcentrationInfo,
  AgeBucket,
  ComparableAsset,
  DUEL_PAIRS,
  getAssetDisplayLabel,
  getHoldingDays,
  getAvgDailyReturnPercent,
} from './types';
import { buildPortfolioAiInsight } from './buildAiInsight';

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
  const [whatIfScenarios, setWhatIfScenarios] = useState<WhatIfScenario[]>([]);
  const [topWinners, setTopWinners] = useState<RankedAsset[]>([]);
  const [topLosers, setTopLosers] = useState<RankedAsset[]>([]);
  const [typeDuels, setTypeDuels] = useState<TypeDuel[]>([]);
  const [costVsCurrent, setCostVsCurrent] = useState<CostVsCurrentRow[]>([]);
  const [concentration, setConcentration] = useState<ConcentrationInfo | null>(null);
  const [newThisMonth, setNewThisMonth] = useState<AgeBucket | null>(null);
  const [olderHoldings, setOlderHoldings] = useState<AgeBucket | null>(null);
  const [comparableAssets, setComparableAssets] = useState<ComparableAsset[]>([]);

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

  // Build all comparison widgets from pre-calculated asset values
  const computeComparisons = useCallback((calcs: AssetCalc[]) => {
    if (calcs.length === 0) {
      setWhatIfScenarios([]);
      setTopWinners([]);
      setTopLosers([]);
      setTypeDuels([]);
      setCostVsCurrent([]);
      setConcentration(null);
      setNewThisMonth(null);
      setOlderHoldings(null);
      setComparableAssets([]);
      return;
    }

    const totalCurrent = calcs.reduce((s, c) => s + c.currentValueTRY, 0);
    const totalPurchase = calcs.reduce((s, c) => s + c.purchaseValueTRY, 0);

    setComparableAssets(
      calcs.map(({ asset, currentValueTRY, purchaseValueTRY }) => {
        const gainInTRY = currentValueTRY - purchaseValueTRY;
        const gainPercent = purchaseValueTRY > 0 ? (gainInTRY / purchaseValueTRY) * 100 : (asset.gainPercent || 0);
        return {
          id: asset.id,
          symbol: asset.symbol,
          name: asset.name,
          type: asset.type,
          quantity: asset.quantity,
          purchasePrice: asset.purchasePrice,
          currentPrice: asset.currentPrice,
          purchaseDate: asset.purchaseDate,
          purchaseValueTRY,
          currentValueTRY,
          gainInTRY,
          gainPercent,
          holdingDays: getHoldingDays(asset.purchaseDate),
          avgDailyReturnPercent: getAvgDailyReturnPercent(gainPercent, asset.purchaseDate),
          portfolioWeightPercent: totalCurrent > 0 ? (currentValueTRY / totalCurrent) * 100 : 0,
        };
      }).sort((a, b) => a.symbol.localeCompare(b.symbol))
    );

    // Per-type aggregates
    const byType: Record<string, { purchase: number; current: number; gain: number }> = {};
    calcs.forEach(({ asset, currentValueTRY, purchaseValueTRY }) => {
      const type = asset.type.toLowerCase();
      if (!byType[type]) byType[type] = { purchase: 0, current: 0, gain: 0 };
      byType[type].purchase += purchaseValueTRY;
      byType[type].current += currentValueTRY;
      byType[type].gain += currentValueTRY - purchaseValueTRY;
    });

    const typeReturn = (type: string) => {
      const row = byType[type];
      if (!row || row.purchase <= 0) return 0;
      return (row.gain / row.purchase) * 100;
    };

    // 1) What-if: entire purchase invested at each type's return
    const scenarios: WhatIfScenario[] = Object.keys(byType).map((type) => {
      const ret = typeReturn(type);
      const hypotheticalValue = totalPurchase * (1 + ret / 100);
      return {
        type,
        hypotheticalValue,
        actualValue: totalCurrent,
        difference: hypotheticalValue - totalCurrent,
        returnPercent: ret,
      };
    }).sort((a, b) => b.hypotheticalValue - a.hypotheticalValue);
    setWhatIfScenarios(scenarios);

    // 2) Winners / losers by gainPercent
    const ranked: RankedAsset[] = calcs.map(({ asset, currentValueTRY, purchaseValueTRY }) => {
      const gainInTRY = currentValueTRY - purchaseValueTRY;
      const gainPercent = purchaseValueTRY > 0 ? (gainInTRY / purchaseValueTRY) * 100 : (asset.gainPercent || 0);
      return {
        id: asset.id,
        symbol: asset.symbol,
        name: asset.name,
        type: asset.type,
        gainPercent,
        gainInTRY,
      };
    }).sort((a, b) => b.gainPercent - a.gainPercent);

    setTopWinners(ranked.filter((a) => a.gainPercent > 0).slice(0, 3));
    setTopLosers([...ranked].filter((a) => a.gainPercent < 0).sort((a, b) => a.gainPercent - b.gainPercent).slice(0, 3));

    // 3) Type duels
    const available = new Set(Object.keys(byType));
    const duels: TypeDuel[] = [];
    DUEL_PAIRS.forEach(([left, right]) => {
      if (!available.has(left) || !available.has(right)) return;
      const leftReturn = typeReturn(left);
      const rightReturn = typeReturn(right);
      const winner =
        Math.abs(leftReturn - rightReturn) < 0.01
          ? 'tie'
          : leftReturn > rightReturn
            ? 'left'
            : 'right';
      duels.push({ leftType: left, rightType: right, leftReturn, rightReturn, winner });
    });
    // Fill remaining pairwise if few preset duels matched
    if (duels.length === 0) {
      const types = Object.keys(byType);
      for (let i = 0; i < types.length; i++) {
        for (let j = i + 1; j < types.length; j++) {
          const leftReturn = typeReturn(types[i]);
          const rightReturn = typeReturn(types[j]);
          const winner =
            Math.abs(leftReturn - rightReturn) < 0.01
              ? 'tie'
              : leftReturn > rightReturn
                ? 'left'
                : 'right';
          duels.push({
            leftType: types[i],
            rightType: types[j],
            leftReturn,
            rightReturn,
            winner,
          });
          if (duels.length >= 3) break;
        }
        if (duels.length >= 3) break;
      }
    }
    setTypeDuels(duels.slice(0, 4));

    // 4) Cost vs current
    setCostVsCurrent(
      Object.keys(byType).map((type) => ({
        type,
        purchase: byType[type].purchase,
        current: byType[type].current,
        gain: byType[type].gain,
      })).sort((a, b) => b.current - a.current)
    );

    // 5) Concentration
    const assetShares = calcs
      .map(({ asset, currentValueTRY }) => ({
        symbol: asset.symbol,
        name: asset.name,
        type: asset.type,
        value: currentValueTRY,
        percent: totalCurrent > 0 ? (currentValueTRY / totalCurrent) * 100 : 0,
      }))
      .sort((a, b) => b.percent - a.percent);

    const typeShares = Object.keys(byType)
      .map((type) => ({
        type,
        value: byType[type].current,
        percent: totalCurrent > 0 ? (byType[type].current / totalCurrent) * 100 : 0,
      }))
      .sort((a, b) => b.percent - a.percent);

    const maxAssetPct = assetShares[0]?.percent ?? 0;
    const maxTypePct = typeShares[0]?.percent ?? 0;
    const maxPct = Math.max(maxAssetPct, maxTypePct);
    setConcentration({
      largestAsset: assetShares[0] || null,
      largestType: typeShares[0] || null,
      level: maxPct >= 40 ? 'high' : maxPct >= 25 ? 'moderate' : 'balanced',
    });

    // 6) New this month vs older
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    monthStart.setHours(0, 0, 0, 0);

    const bucket = (items: AssetCalc[]): AgeBucket => {
      const purchase = items.reduce((s, c) => s + c.purchaseValueTRY, 0);
      const current = items.reduce((s, c) => s + c.currentValueTRY, 0);
      return {
        count: items.length,
        purchase,
        current,
        returnPercent: purchase > 0 ? ((current - purchase) / purchase) * 100 : 0,
      };
    };

    const fresh = calcs.filter(({ asset }) => {
      if (!asset.purchaseDate) return false;
      const d = new Date(asset.purchaseDate);
      d.setHours(0, 0, 0, 0);
      return d >= monthStart;
    });
    const older = calcs.filter(({ asset }) => {
      if (!asset.purchaseDate) return true;
      const d = new Date(asset.purchaseDate);
      d.setHours(0, 0, 0, 0);
      return d < monthStart;
    });

    setNewThisMonth(fresh.length > 0 ? bucket(fresh) : { count: 0, purchase: 0, current: 0, returnPercent: 0 });
    setOlderHoldings(older.length > 0 ? bucket(older) : { count: 0, purchase: 0, current: 0, returnPercent: 0 });
  }, []);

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
    // Keep poller baseline in sync so mount/loadData doesn't trigger a duplicate recalc
    sessionStorage.setItem('last_assets_string', JSON.stringify(assets));
    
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
      computeComparisons(assetCalculations);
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
      computeComparisons([]);
    }
    
    setLoading(false);
  }, [convertToTRY, calculateAssetBreakdown, computeComparisons]);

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
  const hasAssets = Object.keys(assetBreakdown).length > 0 || totalValue > 0;

  const sparkline = useMemo(() => {
    const points = [
      { name: 'Y', value: totalPurchaseValue },
      { name: 'M', value: totalPurchaseValue + (totalGain * 0.35) },
      { name: 'W', value: totalPurchaseValue + (totalGain * 0.65) },
      { name: 'D', value: totalPurchaseValue + (totalGain * 0.85) },
      { name: 'Now', value: totalValue || totalPurchaseValue },
    ];
    return points;
  }, [totalValue, totalPurchaseValue, totalGain]);

  const bestTypeInsight = useMemo(() => {
    if (whatIfScenarios.length === 0) return '';
    const best = whatIfScenarios[0];
    return t('dashboard.bestTypeInsight').replace(
      '{type}',
      t(`assetType.${best.type}`) || best.type
    );
  }, [whatIfScenarios, t]);

  const heroInsight = useMemo(() => {
    if (!hasAssets) return '';

    const gainAbs = Math.abs(totalGainPercent).toFixed(1);

    if (concentration?.level === 'high' && concentration.largestAsset) {
      return t('dashboard.heroInsightConcentrated')
        .replace('{symbol}', getAssetDisplayLabel(concentration.largestAsset))
        .replace(
          '{type}',
          t(`assetType.${concentration.largestAsset.type}`) || concentration.largestAsset.type
        )
        .replace('{weight}', concentration.largestAsset.percent.toFixed(1))
        .replace('{gain}', `${totalGainPercent >= 0 ? '+' : '-'}${gainAbs}`);
    }

    if (totalGainPercent >= 0) {
      return t('dashboard.heroInsightPositive')
        .replace('{gain}', gainAbs)
        .replace('{cost}', formatCurrency(totalPurchaseValue, 'TRY'))
        .replace('{value}', formatCurrency(totalValue, 'TRY'));
    }

    return t('dashboard.heroInsightNegative')
      .replace('{gain}', gainAbs)
      .replace('{cost}', formatCurrency(totalPurchaseValue, 'TRY'))
      .replace('{value}', formatCurrency(totalValue, 'TRY'));
  }, [
    hasAssets,
    concentration,
    totalGainPercent,
    totalPurchaseValue,
    totalValue,
    t,
    formatCurrency,
  ]);

  const aiInsight = useMemo(
    () =>
      buildPortfolioAiInsight(
        comparableAssets,
        concentration,
        totalGainPercent,
        t,
        formatCurrency
      ),
    [comparableAssets, concentration, totalGainPercent, t, formatCurrency]
  );

  const gainLabel = `${isPositive ? '+' : ''}${formatCurrency(Math.abs(totalGain), 'TRY')} (${isPositive ? '+' : ''}${totalGainPercent.toFixed(2)}%)`;

  // Hero count-up must use the selected-currency amount (totals are stored in TRY)
  const displayTotalValue = convertFromTRY(totalValue, selectedCurrency);
  const displaySparkline = sparkline.map((p) => ({
    ...p,
    value: convertFromTRY(p.value, selectedCurrency),
  }));

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-sky-50 via-slate-50 to-amber-50/40 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 transition-colors">
      <Navigation />
      <div className="max-w-[96rem] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <PortfolioHero
          title={t('dashboard.title')}
          subtitle={t('dashboard.heroSubtitle')}
          totalValueLabel={t('dashboard.totalPortfolioValue')}
          formattedValue={formatCurrency(totalValue, 'TRY')}
          numericValue={displayTotalValue}
          currencyCode={selectedCurrency}
          isPositive={isPositive}
          gainLabel={gainLabel}
          insight={heroInsight}
          loading={loading}
          sparkline={displaySparkline}
          empty={!loading && !hasAssets}
          emptyTitle={t('dashboard.emptyTitle')}
          emptyDesc={t('dashboard.emptyDesc')}
          emptyCta={t('dashboard.emptyCta')}
          loadingLabel={t('common.loading')}
        />

        <StatStrip
          loading={loading}
          loadingLabel="…"
          items={[
            {
              label: t('dashboard.today'),
              percent: dailyChangePercent,
              insight: t('dashboard.statInsightDay'),
            },
            {
              label: t('dashboard.thisWeek'),
              percent: weeklyChangePercent,
              insight: t('dashboard.statInsightWeek'),
            },
            {
              label: t('dashboard.thisMonth'),
              percent: monthlyChangePercent,
              insight: t('dashboard.statInsightMonth'),
            },
            {
              label: t('dashboard.thisYear'),
              percent: yearlyChangePercent,
              insight: t('dashboard.statInsightYear'),
            },
          ]}
        />

        <OverviewCharts
          t={t}
          formatCurrency={formatCurrency}
          loading={loading}
          assetBreakdown={assetBreakdown}
          returnChartData={returnChartData}
        />

        <ComparisonHub
          t={t}
          formatCurrency={formatCurrency}
          loading={loading}
          hasAssets={hasAssets}
          totalValue={totalValue}
          whatIfScenarios={whatIfScenarios}
          topWinners={topWinners}
          topLosers={topLosers}
          typeDuels={typeDuels}
          costVsCurrent={costVsCurrent}
          concentration={concentration}
          newThisMonth={newThisMonth}
          olderHoldings={olderHoldings}
          bestTypeInsight={bestTypeInsight}
          comparableAssets={comparableAssets}
        />

        {/* Insight footer — driven by the user's own holdings */}
        <section className="relative overflow-hidden rounded-2xl border border-sky-200/70 dark:border-slate-700 mb-8">
          <div className="absolute inset-0 bg-gradient-to-r from-sky-600/10 via-amber-400/10 to-transparent dark:from-sky-500/20 dark:via-amber-500/10" />
          <div className="relative p-6 md:p-8 flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-white text-xl shadow-lg shadow-sky-600/30">
              💡
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-1">
                {t('dashboard.aiInsights')}
              </h2>
              <h3 className="font-medium text-slate-800 dark:text-slate-100 mb-1">
                {aiInsight.title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
                {aiInsight.body}
              </p>
              <div className="mt-3 text-xs font-medium text-slate-500 dark:text-slate-400">
                {t('dashboard.confidence')}: {aiInsight.confidence}%
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
