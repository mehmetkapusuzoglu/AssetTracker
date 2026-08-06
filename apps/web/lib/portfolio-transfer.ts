import type { Asset } from '@asset-tracker/api-client';

export const PORTFOLIO_EXPORT_VERSION = 1;
export const PORTFOLIO_EXPORT_APP = 'AssetTracker';

export type PortfolioImportMode = 'replace' | 'merge';

export interface PortfolioExportPayload {
  version: number;
  app: string;
  exportedAt: string;
  assetCount: number;
  assets: Asset[];
}

const REQUIRED_FIELDS: Array<keyof Asset> = [
  'id',
  'type',
  'symbol',
  'name',
  'quantity',
  'purchasePrice',
  'purchaseCurrency',
  'purchaseDate',
];

function asNumber(value: unknown, fallback = 0): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function asString(value: unknown, fallback = ''): string {
  if (value == null) return fallback;
  return String(value);
}

export function normalizeAsset(raw: Partial<Asset> & Record<string, unknown>): Asset | null {
  if (!raw || typeof raw !== 'object') return null;

  const type = asString(raw.type).trim();
  const symbol = asString(raw.symbol).trim();
  const name = asString(raw.name).trim();
  if (!type || !symbol || !name) return null;

  const id = asString(raw.id).trim() || `import-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  const quantity = asNumber(raw.quantity);
  const purchasePrice = asNumber(raw.purchasePrice);
  const currentPrice = asNumber(raw.currentPrice, purchasePrice);
  const purchaseCurrency = asString(raw.purchaseCurrency, 'TRY') || 'TRY';
  const currentCurrency = asString(raw.currentCurrency, purchaseCurrency) || purchaseCurrency;
  const purchaseDate = asString(raw.purchaseDate, new Date().toISOString().slice(0, 10));

  const currentValue = asNumber(raw.currentValue, quantity * currentPrice);
  const currentValueInTRY = asNumber(raw.currentValueInTRY, currentValue);
  const gain = asNumber(raw.gain, currentValue - quantity * purchasePrice);
  const gainPercent = asNumber(
    raw.gainPercent,
    purchasePrice > 0 ? ((currentPrice - purchasePrice) / purchasePrice) * 100 : 0
  );
  const gainInTRY = asNumber(raw.gainInTRY, gain);

  return {
    id,
    type,
    symbol,
    name,
    quantity,
    purchasePrice,
    purchaseCurrency,
    purchaseDate,
    currentPrice,
    currentCurrency,
    currentValue,
    currentValueInTRY,
    gain,
    gainPercent,
    gainInTRY,
  };
}

export function buildPortfolioExport(assets: Asset[]): PortfolioExportPayload {
  return {
    version: PORTFOLIO_EXPORT_VERSION,
    app: PORTFOLIO_EXPORT_APP,
    exportedAt: new Date().toISOString(),
    assetCount: assets.length,
    assets: assets.map((a) => ({ ...a })),
  };
}

export function downloadPortfolioExport(assets: Asset[], filename?: string): void {
  const payload = buildPortfolioExport(assets);
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const stamp = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || `asset-tracker-portfolio-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function parsePortfolioImport(rawText: string): Asset[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('INVALID_JSON');
  }

  let list: unknown[] = [];

  if (Array.isArray(parsed)) {
    list = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if (Array.isArray(obj.assets)) {
      list = obj.assets;
    } else if (Array.isArray(obj.data)) {
      list = obj.data;
    } else {
      throw new Error('MISSING_ASSETS');
    }
  } else {
    throw new Error('INVALID_FORMAT');
  }

  const assets = list
    .map((item) => normalizeAsset((item || {}) as Partial<Asset> & Record<string, unknown>))
    .filter((a): a is Asset => Boolean(a));

  if (assets.length === 0) {
    throw new Error('EMPTY_ASSETS');
  }

  // Soft validation: ensure required fields survived normalization
  for (const asset of assets) {
    for (const field of REQUIRED_FIELDS) {
      if (asset[field] === undefined || asset[field] === null || asset[field] === '') {
        throw new Error('INVALID_ASSET');
      }
    }
  }

  return assets;
}

export function mergePortfolioAssets(existing: Asset[], incoming: Asset[]): Asset[] {
  const byId = new Map<string, Asset>();
  const byKey = new Map<string, Asset>();

  const keyOf = (a: Asset) =>
    `${a.type.toLowerCase()}|${a.symbol.toUpperCase()}|${a.purchaseDate}|${a.purchasePrice}`;

  for (const asset of existing) {
    byId.set(asset.id, asset);
    byKey.set(keyOf(asset), asset);
  }

  for (const asset of incoming) {
    if (byId.has(asset.id)) {
      byId.set(asset.id, asset);
      byKey.set(keyOf(asset), asset);
      continue;
    }
    const key = keyOf(asset);
    if (byKey.has(key)) {
      // Same logical asset without matching id — replace by key, keep existing id
      const prev = byKey.get(key)!;
      const merged = { ...asset, id: prev.id };
      byId.set(prev.id, merged);
      byKey.set(key, merged);
      continue;
    }
    byId.set(asset.id, asset);
    byKey.set(key, asset);
  }

  return Array.from(byId.values());
}

/**
 * Keep all existing assets untouched; append only incoming assets that are not
 * already present (by id or by type+symbol+purchaseDate+purchasePrice).
 */
export function mergePortfolioAssetsKeepExisting(existing: Asset[], incoming: Asset[]): Asset[] {
  const keyOf = (a: Asset) =>
    `${a.type.toLowerCase()}|${a.symbol.toUpperCase()}|${a.purchaseDate}|${a.purchasePrice}`;

  const result = [...existing];
  const byId = new Set(existing.map((a) => a.id));
  const byKey = new Set(existing.map(keyOf));

  for (const asset of incoming) {
    if (byId.has(asset.id)) continue;
    const key = keyOf(asset);
    if (byKey.has(key)) continue;
    result.push(asset);
    byId.add(asset.id);
    byKey.add(key);
  }

  return result;
}

export async function readPortfolioFile(file: File): Promise<Asset[]> {
  const text = await file.text();
  return parsePortfolioImport(text);
}
