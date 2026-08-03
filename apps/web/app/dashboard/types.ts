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
  /** Total return % divided by holding days (min 1 day) */
  avgDailyReturnPercent: number;
  holdingDays: number;
  portfolioWeightPercent: number;
}

export function getHoldingDays(purchaseDate: string, now: Date = new Date()): number {
  if (!purchaseDate) return 1;
  const raw = /^\d{4}-\d{2}-\d{2}$/.test(purchaseDate)
    ? `${purchaseDate}T00:00:00`
    : purchaseDate;
  const start = new Date(raw);
  if (Number.isNaN(start.getTime())) return 1;
  const ms = now.getTime() - start.getTime();
  if (ms < 0) return 1;
  return Math.max(1, Math.floor(ms / 86_400_000) + 1);
}

export function getAvgDailyReturnPercent(gainPercent: number, purchaseDate: string): number {
  return gainPercent / getHoldingDays(purchaseDate);
}

export interface PortfolioAiInsight {
  title: string;
  body: string;
  confidence: number;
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

type AssetLabelSource = { type?: string; symbol: string; name: string };

/**
 * Human-readable primary label for dashboard copy.
 * Gold/silver (and other opaque short codes) prefer the full name over ticker-like symbols (e.g. "C" → "Çeyrek Altın").
 */
export function getAssetDisplayLabel(asset: AssetLabelSource): string {
  const type = (asset.type || '').toLowerCase();
  const name = (asset.name || '').trim();
  const symbol = (asset.symbol || '').trim();

  if ((type === 'gold' || type === 'silver') && name) {
    return name;
  }

  // Very short codes are unreadable without the name
  if (symbol.length <= 2 && name && name.toLowerCase() !== symbol.toLowerCase()) {
    return name;
  }

  return symbol || name || '—';
}

/** Optional secondary line under the display label (skip cryptic gold codes). */
export function getAssetSecondaryLabel(asset: AssetLabelSource): string | null {
  const primary = getAssetDisplayLabel(asset);
  const name = (asset.name || '').trim();
  const symbol = (asset.symbol || '').trim();
  const type = (asset.type || '').toLowerCase();

  if (type === 'gold' || type === 'silver') {
    return null;
  }

  if (primary === symbol && name && name !== symbol) {
    return name;
  }

  if (primary === name && symbol && symbol !== name && symbol.length > 2) {
    return symbol;
  }

  return null;
}
