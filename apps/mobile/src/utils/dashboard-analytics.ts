import type {
  AgeBucket,
  Asset,
  AssetCalc,
  ComparableAsset,
  ConcentrationInfo,
  CostVsCurrentRow,
  RankedAsset,
  TypeDuel,
  WhatIfScenario,
} from '@/types';
import {
  DUEL_PAIRS,
  getAvgDailyReturnPercent,
  getHoldingDays,
} from '@/types';
import {convertToTRYSync} from './pnl';

export {DUEL_PAIRS};

export type PeriodChange = {
  change: number;
  changePercent: number;
};

export type DateBasedChanges = {
  daily: PeriodChange;
  weekly: PeriodChange;
  monthly: PeriodChange;
  yearly: PeriodChange;
};

export type AssetBreakdownRow = {
  value: number;
  percent: number;
  totalPurchase: number;
  totalGain: number;
};

export type PortfolioComparisons = {
  whatIfScenarios: WhatIfScenario[];
  topWinners: RankedAsset[];
  topLosers: RankedAsset[];
  typeDuels: TypeDuel[];
  costVsCurrent: CostVsCurrentRow[];
  concentration: ConcentrationInfo | null;
  newThisMonth: AgeBucket;
  olderHoldings: AgeBucket;
  comparableAssets: ComparableAsset[];
};

function emptyPeriod(): PeriodChange {
  return {change: 0, changePercent: 0};
}

function emptyBucket(): AgeBucket {
  return {count: 0, purchase: 0, current: 0, returnPercent: 0};
}

export function toAssetCalcs(
  assets: Asset[],
  rates?: Map<string, number>,
): AssetCalc[] {
  return assets.map(asset => {
    const currentValueTRY =
      asset.currentValueInTRY > 0
        ? asset.currentValueInTRY
        : rates
          ? convertToTRYSync(
              asset.currentValue || asset.quantity * asset.currentPrice,
              asset.currentCurrency || asset.purchaseCurrency,
              rates,
            )
          : 0;

    const purchaseNative = asset.quantity * asset.purchasePrice;
    const purchaseValueTRY =
      typeof asset.gainInTRY === 'number' && asset.currentValueInTRY > 0
        ? asset.currentValueInTRY - asset.gainInTRY
        : rates
          ? convertToTRYSync(
              purchaseNative,
              asset.purchaseCurrency || 'TRY',
              rates,
            )
          : purchaseNative;

    return {asset, currentValueTRY, purchaseValueTRY};
  });
}

/** Web `calculateDateBasedChanges` — pure version returning period P&L. */
export function calculateDateBasedChanges(
  assets: Asset[],
  rates: Map<string, number>,
  preCalculatedValues?: AssetCalc[],
): DateBasedChanges {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  today.setHours(0, 0, 0, 0);

  const weekAgo = new Date(today);
  weekAgo.setDate(weekAgo.getDate() - 7);

  const monthStart = new Date(today);
  monthStart.setDate(1);

  const yearStart = new Date(today);
  yearStart.setMonth(0, 1);

  const assetCalculations = (
    preCalculatedValues ?? toAssetCalcs(assets, rates)
  ).map(row => ({
    ...row,
    purchaseDate: new Date(row.asset.purchaseDate),
  }));

  const calculateChangeForRange = (startDate: Date, endDate: Date): PeriodChange => {
    let total = 0;
    let totalPurchase = 0;

    for (const {
      currentValueTRY,
      purchaseValueTRY,
      purchaseDate,
    } of assetCalculations) {
      const purchaseDateNormalized = new Date(purchaseDate);
      purchaseDateNormalized.setHours(0, 0, 0, 0);
      if (
        purchaseDateNormalized >= startDate &&
        purchaseDateNormalized <= endDate
      ) {
        total += currentValueTRY;
        totalPurchase += purchaseValueTRY;
      }
    }

    const change = total - totalPurchase;
    const changePercent =
      totalPurchase > 0 ? (change / totalPurchase) * 100 : 0;
    return {change, changePercent};
  };

  return {
    daily: calculateChangeForRange(today, today),
    weekly: calculateChangeForRange(weekAgo, today),
    monthly: calculateChangeForRange(monthStart, today),
    yearly: calculateChangeForRange(yearStart, today),
  };
}

/** Web `computeComparisons` — pure return value. */
export function computeComparisons(calcs: AssetCalc[]): PortfolioComparisons {
  if (calcs.length === 0) {
    return {
      whatIfScenarios: [],
      topWinners: [],
      topLosers: [],
      typeDuels: [],
      costVsCurrent: [],
      concentration: null,
      newThisMonth: emptyBucket(),
      olderHoldings: emptyBucket(),
      comparableAssets: [],
    };
  }

  const totalCurrent = calcs.reduce((s, c) => s + c.currentValueTRY, 0);
  const totalPurchase = calcs.reduce((s, c) => s + c.purchaseValueTRY, 0);

  const comparableAssets: ComparableAsset[] = calcs
    .map(({asset, currentValueTRY, purchaseValueTRY}) => {
      const gainInTRY = currentValueTRY - purchaseValueTRY;
      const gainPercent =
        purchaseValueTRY > 0
          ? (gainInTRY / purchaseValueTRY) * 100
          : asset.gainPercent || 0;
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
        avgDailyReturnPercent: getAvgDailyReturnPercent(
          gainPercent,
          asset.purchaseDate,
        ),
        portfolioWeightPercent:
          totalCurrent > 0 ? (currentValueTRY / totalCurrent) * 100 : 0,
      };
    })
    .sort((a, b) => a.symbol.localeCompare(b.symbol));

  const byType: Record<
    string,
    {purchase: number; current: number; gain: number}
  > = {};
  calcs.forEach(({asset, currentValueTRY, purchaseValueTRY}) => {
    const type = asset.type.toLowerCase();
    if (!byType[type]) byType[type] = {purchase: 0, current: 0, gain: 0};
    byType[type].purchase += purchaseValueTRY;
    byType[type].current += currentValueTRY;
    byType[type].gain += currentValueTRY - purchaseValueTRY;
  });

  const typeReturn = (type: string) => {
    const row = byType[type];
    if (!row || row.purchase <= 0) return 0;
    return (row.gain / row.purchase) * 100;
  };

  const whatIfScenarios: WhatIfScenario[] = Object.keys(byType)
    .map(type => {
      const ret = typeReturn(type);
      const hypotheticalValue = totalPurchase * (1 + ret / 100);
      return {
        type,
        hypotheticalValue,
        actualValue: totalCurrent,
        difference: hypotheticalValue - totalCurrent,
        returnPercent: ret,
      };
    })
    .sort((a, b) => b.hypotheticalValue - a.hypotheticalValue);

  const ranked: RankedAsset[] = calcs
    .map(({asset, currentValueTRY, purchaseValueTRY}) => {
      const gainInTRY = currentValueTRY - purchaseValueTRY;
      const gainPercent =
        purchaseValueTRY > 0
          ? (gainInTRY / purchaseValueTRY) * 100
          : asset.gainPercent || 0;
      return {
        id: asset.id,
        symbol: asset.symbol,
        name: asset.name,
        type: asset.type,
        gainPercent,
        gainInTRY,
      };
    })
    .sort((a, b) => b.gainPercent - a.gainPercent);

  const topWinners = ranked.filter(a => a.gainPercent > 0).slice(0, 3);
  const topLosers = [...ranked]
    .filter(a => a.gainPercent < 0)
    .sort((a, b) => a.gainPercent - b.gainPercent)
    .slice(0, 3);

  const available = new Set(Object.keys(byType));
  const typeDuels: TypeDuel[] = [];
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
    typeDuels.push({
      leftType: left,
      rightType: right,
      leftReturn,
      rightReturn,
      winner,
    });
  });

  if (typeDuels.length === 0) {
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
        typeDuels.push({
          leftType: types[i],
          rightType: types[j],
          leftReturn,
          rightReturn,
          winner,
        });
        if (typeDuels.length >= 3) break;
      }
      if (typeDuels.length >= 3) break;
    }
  }

  const costVsCurrent: CostVsCurrentRow[] = Object.keys(byType)
    .map(type => ({
      type,
      purchase: byType[type].purchase,
      current: byType[type].current,
      gain: byType[type].gain,
    }))
    .sort((a, b) => b.current - a.current);

  const assetShares = calcs
    .map(({asset, currentValueTRY}) => ({
      symbol: asset.symbol,
      name: asset.name,
      type: asset.type,
      value: currentValueTRY,
      percent: totalCurrent > 0 ? (currentValueTRY / totalCurrent) * 100 : 0,
    }))
    .sort((a, b) => b.percent - a.percent);

  const typeShares = Object.keys(byType)
    .map(type => ({
      type,
      value: byType[type].current,
      percent:
        totalCurrent > 0 ? (byType[type].current / totalCurrent) * 100 : 0,
    }))
    .sort((a, b) => b.percent - a.percent);

  const maxAssetPct = assetShares[0]?.percent ?? 0;
  const maxTypePct = typeShares[0]?.percent ?? 0;
  const maxPct = Math.max(maxAssetPct, maxTypePct);
  const concentration: ConcentrationInfo = {
    largestAsset: assetShares[0] || null,
    largestType: typeShares[0] || null,
    level: maxPct >= 40 ? 'high' : maxPct >= 25 ? 'moderate' : 'balanced',
  };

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

  const fresh = calcs.filter(({asset}) => {
    if (!asset.purchaseDate) return false;
    const d = new Date(asset.purchaseDate);
    d.setHours(0, 0, 0, 0);
    return d >= monthStart;
  });
  const older = calcs.filter(({asset}) => {
    if (!asset.purchaseDate) return true;
    const d = new Date(asset.purchaseDate);
    d.setHours(0, 0, 0, 0);
    return d < monthStart;
  });

  return {
    whatIfScenarios,
    topWinners,
    topLosers,
    typeDuels: typeDuels.slice(0, 4),
    costVsCurrent,
    concentration,
    newThisMonth: fresh.length > 0 ? bucket(fresh) : emptyBucket(),
    olderHoldings: older.length > 0 ? bucket(older) : emptyBucket(),
    comparableAssets,
  };
}

/** Web `calculateAssetBreakdown`. */
export function calculateAssetBreakdown(
  assets: Asset[],
): Record<string, AssetBreakdownRow> {
  const breakdown: Record<string, AssetBreakdownRow> = {};
  const total = assets.reduce(
    (sum, asset) => sum + (asset.currentValueInTRY || 0),
    0,
  );

  assets.forEach(asset => {
    if (!breakdown[asset.type]) {
      breakdown[asset.type] = {
        value: 0,
        percent: 0,
        totalPurchase: 0,
        totalGain: 0,
      };
    }
    breakdown[asset.type].value += asset.currentValueInTRY || 0;
    const purchaseValueTRY =
      asset.purchaseCurrency === 'TRY'
        ? asset.quantity * asset.purchasePrice
        : (asset.currentValueInTRY || 0) - (asset.gainInTRY || 0);
    breakdown[asset.type].totalPurchase += purchaseValueTRY;
    breakdown[asset.type].totalGain += asset.gainInTRY || 0;
  });

  Object.keys(breakdown).forEach(type => {
    breakdown[type].percent =
      total > 0 ? (breakdown[type].value / total) * 100 : 0;
  });

  return breakdown;
}
