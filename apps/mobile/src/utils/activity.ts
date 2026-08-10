import type {ActivityEvent, ActivityKind, Asset} from '@/types';

/** Derive synthetic buy events from current holdings (web has no Transaction model). */
export function holdingsToBuyEvents(assets: Asset[]): ActivityEvent[] {
  return assets.map(asset => ({
    id: `buy-${asset.id}`,
    kind: 'buy' as const,
    assetId: asset.id,
    type: asset.type,
    symbol: asset.symbol,
    name: asset.name,
    quantity: asset.quantity,
    price: asset.purchasePrice,
    currency: asset.purchaseCurrency,
    date: asset.purchaseDate?.slice(0, 10) || asset.purchaseDate,
    note: 'purchase',
  }));
}

export function mergeActivityTimeline(
  assets: Asset[],
  log: ActivityEvent[],
): ActivityEvent[] {
  const buys = holdingsToBuyEvents(assets);
  const combined = [...log, ...buys];
  return combined.sort((a, b) => {
    const da = Date.parse(a.date) || 0;
    const db = Date.parse(b.date) || 0;
    return db - da;
  });
}

export function makeActivityEvent(
  kind: ActivityKind,
  partial: Omit<ActivityEvent, 'id' | 'kind' | 'date'> & {date?: string},
): ActivityEvent {
  return {
    id: `${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    kind,
    date: partial.date || new Date().toISOString(),
    type: partial.type,
    symbol: partial.symbol,
    name: partial.name,
    assetId: partial.assetId,
    quantity: partial.quantity,
    price: partial.price,
    currency: partial.currency,
    note: partial.note,
  };
}
