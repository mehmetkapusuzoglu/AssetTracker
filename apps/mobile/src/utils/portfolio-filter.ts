import type {Asset, Language} from '@/types';

export type PortfolioSortBy =
  | 'name'
  | 'gainPercent'
  | 'currentValue'
  | 'type'
  | 'purchaseDate';

export type PortfolioSortOrder = 'asc' | 'desc';

export const PORTFOLIO_SORT_OPTIONS: PortfolioSortBy[] = [
  'name',
  'gainPercent',
  'currentValue',
  'type',
  'purchaseDate',
];

export const TYPE_GROUP_ORDER = [
  'stock',
  'fund',
  'crypto',
  'gold',
  'silver',
  'currency',
  'cash',
] as const;

export type AssetTypeGroup = {
  type: string;
  label: string;
  assets: Asset[];
  totalValueInTRY: number;
  totalGainInTRY: number;
  gainPercent: number;
};

function purchaseDateMs(dateStr?: string): number {
  if (!dateStr) return 0;
  const ms = new Date(
    /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? `${dateStr}T00:00:00` : dateStr,
  ).getTime();
  return Number.isFinite(ms) ? ms : 0;
}

function localeTag(language: Language): string {
  return language === 'tr' ? 'tr' : 'en';
}

export function filterAssetsByQuery(
  assets: Asset[],
  searchQuery: string,
  getAssetTypeLabel: (type: string) => string,
): Asset[] {
  const query = searchQuery.trim().toLowerCase();
  if (!query) return assets;
  return assets.filter(asset => {
    const assetTypeLabel = getAssetTypeLabel(asset.type).toLowerCase();
    return (
      asset.name.toLowerCase().includes(query) ||
      asset.symbol.toLowerCase().includes(query) ||
      asset.type.toLowerCase().includes(query) ||
      assetTypeLabel.includes(query)
    );
  });
}

export function compareAssets(
  a: Asset,
  b: Asset,
  opts: {
    sortBy: PortfolioSortBy;
    sortOrder: PortfolioSortOrder;
    language: Language;
    getAssetTypeLabel: (type: string) => string;
    withinGroup?: boolean;
  },
): number {
  const {
    sortBy,
    sortOrder,
    language,
    getAssetTypeLabel,
    withinGroup = false,
  } = opts;
  const loc = localeTag(language);
  let comparison = 0;

  switch (sortBy) {
    case 'name':
      if (withinGroup) {
        comparison =
          a.symbol.localeCompare(b.symbol, loc, {sensitivity: 'base'}) ||
          a.name.localeCompare(b.name, loc, {sensitivity: 'base'});
      } else {
        comparison = a.name.localeCompare(b.name, loc, {sensitivity: 'base'});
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
        loc,
      );
      break;
    case 'purchaseDate':
      comparison = purchaseDateMs(a.purchaseDate) - purchaseDateMs(b.purchaseDate);
      break;
    default:
      comparison = 0;
  }

  return sortOrder === 'asc' ? comparison : -comparison;
}

function groupSortMetric(
  typeKey: string,
  list: Asset[],
  sortBy: PortfolioSortBy,
  language: Language,
  getAssetTypeLabel: (type: string) => string,
): number | string {
  switch (sortBy) {
    case 'name':
    case 'type':
      return getAssetTypeLabel(typeKey).toLocaleLowerCase(localeTag(language));
    case 'gainPercent': {
      const gain = list.reduce((s, a) => s + (a.gainInTRY || 0), 0);
      const value = list.reduce((s, a) => s + (a.currentValueInTRY || 0), 0);
      const cost = value - gain;
      return cost > 0 ? gain / cost : 0;
    }
    case 'currentValue':
      return list.reduce((s, a) => s + (a.currentValueInTRY || 0), 0);
    case 'purchaseDate': {
      const times = list
        .map(a => purchaseDateMs(a.purchaseDate))
        .filter(t => t > 0);
      if (times.length === 0) return 0;
      return Math.min(...times);
    }
    default:
      return 0;
  }
}

export function filterAndSortAssets(
  assets: Asset[],
  opts: {
    searchQuery: string;
    sortBy: PortfolioSortBy;
    sortOrder: PortfolioSortOrder;
    language: Language;
    getAssetTypeLabel: (type: string) => string;
  },
): Asset[] {
  const filtered = filterAssetsByQuery(
    assets,
    opts.searchQuery,
    opts.getAssetTypeLabel,
  );
  return [...filtered].sort((a, b) =>
    compareAssets(a, b, {...opts, withinGroup: false}),
  );
}

export function groupAssetsByType(
  assets: Asset[],
  opts: {
    searchQuery: string;
    sortBy: PortfolioSortBy;
    sortOrder: PortfolioSortOrder;
    language: Language;
    getAssetTypeLabel: (type: string) => string;
  },
): AssetTypeGroup[] {
  const filtered = filterAssetsByQuery(
    assets,
    opts.searchQuery,
    opts.getAssetTypeLabel,
  );
  const loc = localeTag(opts.language);
  const map = new Map<string, Asset[]>();

  for (const asset of filtered) {
    const key = (asset.type || 'other').toLowerCase();
    const list = map.get(key);
    if (list) list.push(asset);
    else map.set(key, [asset]);
  }

  const groups = Array.from(map.entries()).map(([type, list]) => {
    const sortedInside = [...list].sort((a, b) =>
      compareAssets(a, b, {...opts, withinGroup: true}),
    );
    return {
      type,
      label: opts.getAssetTypeLabel(type),
      assets: sortedInside,
      totalValueInTRY: sortedInside.reduce(
        (s, a) => s + (a.currentValueInTRY || 0),
        0,
      ),
      totalGainInTRY: sortedInside.reduce((s, a) => s + (a.gainInTRY || 0), 0),
      metric: groupSortMetric(
        type,
        sortedInside,
        opts.sortBy,
        opts.language,
        opts.getAssetTypeLabel,
      ),
    };
  });

  groups.sort((ga, gb) => {
    const ma = ga.metric;
    const mb = gb.metric;
    let comparison = 0;
    if (typeof ma === 'string' && typeof mb === 'string') {
      comparison = ma.localeCompare(mb, loc, {sensitivity: 'base'});
    } else {
      comparison = Number(ma) - Number(mb);
    }
    if (comparison === 0) {
      const ia = TYPE_GROUP_ORDER.indexOf(
        ga.type as (typeof TYPE_GROUP_ORDER)[number],
      );
      const ib = TYPE_GROUP_ORDER.indexOf(
        gb.type as (typeof TYPE_GROUP_ORDER)[number],
      );
      const ra = ia === -1 ? 999 : ia;
      const rb = ib === -1 ? 999 : ib;
      if (ra !== rb) return ra - rb;
      return ga.label.localeCompare(gb.label, loc);
    }
    return opts.sortOrder === 'asc' ? comparison : -comparison;
  });

  return groups.map(
    ({type, label, assets: groupList, totalValueInTRY, totalGainInTRY}) => {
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
    },
  );
}
