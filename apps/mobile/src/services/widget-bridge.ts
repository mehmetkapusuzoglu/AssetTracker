import {NativeModules, Platform} from 'react-native';
import {localCalendarDateKey} from '@/types';

export type WidgetAssetSnapshot = {
  type: string;
  symbol: string;
  quantity: number;
};

export type WidgetSnapshot = {
  totalValueTRY: number;
  totalValueFormatted: string;
  totalGainTRY: number;
  totalGainFormatted: string;
  dailyChangeTRY: number;
  dailyChangeFormatted: string;
  lastUpdated: string;
  lastUpdatedFormatted: string;
  locale: string;
  hasData: boolean;
  assetsJson: string;
  /** Remaining valuations today; -1 means unlimited (admin). */
  remainingValuations: number;
  /** Plan daily limit; -1 means unlimited. */
  valuationLimit: number;
  /** Local calendar day YYYY-MM-DD for the remaining count. */
  valuationDayKey: string;
};

type WidgetBridgeNative = {
  updateSnapshot(snapshot: WidgetSnapshot): Promise<void>;
  drainPendingQuotaConsumes?: () => Promise<number>;
};

const NativeWidgetBridge: WidgetBridgeNative | undefined =
  NativeModules.WidgetBridge;

export async function updateWidgetSnapshot(
  snapshot: WidgetSnapshot,
): Promise<void> {
  if (!NativeWidgetBridge?.updateSnapshot) {
    return;
  }
  try {
    await NativeWidgetBridge.updateSnapshot(snapshot);
  } catch (e) {
    if (__DEV__) {
      console.warn('[widget-bridge] update failed', e);
    }
  }
}

/** Returns how many widget refreshes need to be applied to the membership quota. */
export async function drainPendingQuotaConsumes(): Promise<number> {
  if (!NativeWidgetBridge?.drainPendingQuotaConsumes) {
    return 0;
  }
  try {
    const count = await NativeWidgetBridge.drainPendingQuotaConsumes();
    return typeof count === 'number' && Number.isFinite(count)
      ? Math.max(0, Math.floor(count))
      : 0;
  } catch (e) {
    if (__DEV__) {
      console.warn('[widget-bridge] drain pending quota failed', e);
    }
    return 0;
  }
}

export function buildWidgetAssetsJson(
  assets: Array<{type: string; symbol: string; quantity: number}>,
): string {
  return JSON.stringify(
    assets.map(asset => ({
      type: asset.type,
      symbol: asset.symbol,
      quantity: asset.quantity,
    })),
  );
}

export function encodeValuationQuota(remaining: number, limit: number): {
  remainingValuations: number;
  valuationLimit: number;
  valuationDayKey: string;
} {
  return {
    remainingValuations: Number.isFinite(remaining) ? Math.max(0, remaining) : -1,
    valuationLimit: Number.isFinite(limit) ? Math.max(0, limit) : -1,
    valuationDayKey: localCalendarDateKey(),
  };
}

export const WIDGET_DEEP_LINK = 'assettracker://refresh-prices';

export function isWidgetRefreshDeepLink(url: string | null | undefined): boolean {
  if (!url) {
    return false;
  }
  const normalized = url.trim().toLowerCase();
  return (
    normalized === WIDGET_DEEP_LINK ||
    normalized.startsWith(`${WIDGET_DEEP_LINK}?`) ||
    normalized.startsWith(`${WIDGET_DEEP_LINK}/`)
  );
}

export const widgetBridgeSupported =
  Platform.OS === 'ios' || Platform.OS === 'android';
