/**
 * Ported from:
 * - packages/api-client/src/queries/assets.ts
 * - apps/web/app/dashboard/types.ts (Asset + type meta)
 */

/** Canonical portfolio holding (web UI / api-client shape). */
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
  /** Dealer buy (alış / bozdurma) unit price from last market refresh. */
  currentBuyPrice?: number;
  /** Portfolio value at current buy quotes (TRY). */
  liquidationValueInTRY?: number;
  gain: number;
  gainPercent: number;
  gainInTRY: number;
}

/** Alias of api-client CreateAssetDto */
export interface CreateAssetDto {
  type: string;
  symbol: string;
  name: string;
  quantity: number;
  purchasePrice: number;
  purchaseCurrency: string;
  purchaseDate: string;
}

export type CreateAssetInput = CreateAssetDto;

export interface UpdateAssetDto {
  type?: string;
  symbol?: string;
  name?: string;
  quantity?: number;
  purchasePrice?: number;
  purchaseCurrency?: string;
  purchaseDate?: string;
  currentPrice?: number;
  currentCurrency?: string;
  currentValue?: number;
  currentValueInTRY?: number;
  gain?: number;
  gainPercent?: number;
  gainInTRY?: number;
}

/**
 * Shared-package enum (packages/shared) — keep for domain parity.
 * Web UI mostly uses lowercase string types.
 */
export enum AssetType {
  CURRENCY = 'CURRENCY',
  CASH = 'CASH',
  GOLD = 'GOLD',
  SILVER = 'SILVER',
  STOCK = 'STOCK',
  INDEX = 'INDEX',
  FUND = 'FUND',
  CRYPTO = 'CRYPTO',
}

/** Ocean / gold finance palette + per-type identity (web dashboard). */
export const ASSET_TYPE_META: Record<
  string,
  {color: string; soft: string; labelKey: string; icon: string}
> = {
  stock: {
    color: '#0284c7',
    soft: 'rgba(2,132,199,0.12)',
    labelKey: 'assetType.stock',
    icon: 'trending-up',
  },
  gold: {
    color: '#d97706',
    soft: 'rgba(217,119,6,0.14)',
    labelKey: 'assetType.gold',
    icon: 'medal',
  },
  silver: {
    color: '#64748b',
    soft: 'rgba(100,116,139,0.14)',
    labelKey: 'assetType.silver',
    icon: 'disc',
  },
  currency: {
    color: '#0891b2',
    soft: 'rgba(8,145,178,0.12)',
    labelKey: 'assetType.currency',
    icon: 'dollar-sign',
  },
  cash: {
    color: '#7c3aed',
    soft: 'rgba(124,58,237,0.12)',
    labelKey: 'assetType.cash',
    icon: 'credit-card',
  },
  fund: {
    color: '#0d9488',
    soft: 'rgba(13,148,136,0.12)',
    labelKey: 'assetType.fund',
    icon: 'briefcase',
  },
  crypto: {
    color: '#ea580c',
    soft: 'rgba(234,88,12,0.12)',
    labelKey: 'assetType.crypto',
    icon: 'cpu',
  },
};

export const ASSET_TYPE_COLORS: Record<string, string> = Object.fromEntries(
  Object.entries(ASSET_TYPE_META).map(([k, v]) => [k, v.color]),
);

export function getTypeMeta(type: string) {
  return (
    ASSET_TYPE_META[type.toLowerCase()] || {
      color: '#64748b',
      soft: 'rgba(100,116,139,0.12)',
      labelKey: `assetType.${type}`,
      icon: 'circle',
    }
  );
}

type AssetLabelSource = {type?: string; symbol: string; name: string};

export function getAssetDisplayLabel(asset: AssetLabelSource): string {
  const type = (asset.type || '').toLowerCase();
  const name = (asset.name || '').trim();
  const symbol = (asset.symbol || '').trim();

  if ((type === 'gold' || type === 'silver') && name) {
    return name;
  }

  if (
    symbol.length <= 2 &&
    name &&
    name.toLowerCase() !== symbol.toLowerCase()
  ) {
    return name;
  }

  return symbol || name || '—';
}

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
