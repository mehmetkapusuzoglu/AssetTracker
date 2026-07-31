export interface Asset {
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

export interface AssetCalc {
  asset: Asset;
  currentValueTRY: number;
  purchaseValueTRY: number;
}

export interface WhatIfScenario {
  type: string;
  hypotheticalValue: number;
  actualValue: number;
  difference: number;
  returnPercent: number;
}

export interface RankedAsset {
  id: string;
  symbol: string;
  name: string;
  type: string;
  gainPercent: number;
  gainInTRY: number;
}

export interface TypeDuel {
  leftType: string;
  rightType: string;
  leftReturn: number;
  rightReturn: number;
  winner: 'left' | 'right' | 'tie';
}

export interface CostVsCurrentRow {
  type: string;
  purchase: number;
  current: number;
  gain: number;
}

export interface ConcentrationInfo {
  largestAsset: { symbol: string; name: string; type: string; percent: number; value: number } | null;
  largestType: { type: string; percent: number; value: number } | null;
  level: 'high' | 'moderate' | 'balanced';
}

export interface AgeBucket {
  count: number;
  purchase: number;
  current: number;
  returnPercent: number;
}

/** User-selected pair comparison row */
export interface ComparableAsset {
  id: string;
  symbol: string;
  name: string;
  type: string;
  quantity: number;
  purchasePrice: number;
  currentPrice: number;
  purchaseDate: string;
  purchaseValueTRY: number;
  currentValueTRY: number;
  gainInTRY: number;
  gainPercent: number;
  portfolioWeightPercent: number;
}

/** Ocean / gold finance palette + per-type identity */
export const ASSET_TYPE_META: Record<
  string,
  { color: string; soft: string; labelKey: string; icon: string }
> = {
  stock: { color: '#0284c7', soft: 'rgba(2,132,199,0.12)', labelKey: 'assetType.stock', icon: '📈' },
  gold: { color: '#d97706', soft: 'rgba(217,119,6,0.14)', labelKey: 'assetType.gold', icon: '🥇' },
  silver: { color: '#64748b', soft: 'rgba(100,116,139,0.14)', labelKey: 'assetType.silver', icon: '🥈' },
  currency: { color: '#0891b2', soft: 'rgba(8,145,178,0.12)', labelKey: 'assetType.currency', icon: '💱' },
  cash: { color: '#7c3aed', soft: 'rgba(124,58,237,0.12)', labelKey: 'assetType.cash', icon: '💵' },
  fund: { color: '#0d9488', soft: 'rgba(13,148,136,0.12)', labelKey: 'assetType.fund', icon: '🏦' },
  crypto: { color: '#ea580c', soft: 'rgba(234,88,12,0.12)', labelKey: 'assetType.crypto', icon: '₿' },
};

export const ASSET_TYPE_COLORS: Record<string, string> = Object.fromEntries(
  Object.entries(ASSET_TYPE_META).map(([k, v]) => [k, v.color])
);

export const DUEL_PAIRS: Array<[string, string]> = [
  ['gold', 'currency'],
  ['stock', 'fund'],
  ['crypto', 'silver'],
  ['gold', 'stock'],
  ['crypto', 'stock'],
];

export function getTypeMeta(type: string) {
  return (
    ASSET_TYPE_META[type.toLowerCase()] || {
      color: '#64748b',
      soft: 'rgba(100,116,139,0.12)',
      labelKey: `assetType.${type}`,
      icon: '●',
    }
  );
}
