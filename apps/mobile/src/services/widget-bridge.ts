import {NativeModules, Platform} from 'react-native';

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
};

type WidgetBridgeNative = {
  updateSnapshot(snapshot: WidgetSnapshot): Promise<void>;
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

export const widgetBridgeSupported = Platform.OS === 'ios' || Platform.OS === 'android';
