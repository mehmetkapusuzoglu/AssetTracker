import {
  CommonActions,
  createNavigationContainerRef,
} from '@react-navigation/native';
import type {RootStackParamList} from './types';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

let pendingPortfolioOpen = false;
let pendingRefreshNudge = false;
let pendingAutoRefresh = false;
const refreshNudgeListeners = new Set<(active: boolean) => void>();
const autoRefreshListeners = new Set<() => void>();

function emitRefreshNudge(active: boolean) {
  pendingRefreshNudge = active;
  refreshNudgeListeners.forEach(listener => listener(active));
}

export function requestOpenPortfolio(options?: {
  refreshNudge?: boolean;
  autoRefresh?: boolean;
}) {
  pendingPortfolioOpen = true;
  if (options?.autoRefresh) {
    pendingAutoRefresh = true;
    autoRefreshListeners.forEach(listener => listener());
  } else if (options?.refreshNudge !== false) {
    emitRefreshNudge(true);
  }
  openPortfolioIfReady();
}

/** Subscribe to widget / deep-link auto refresh requests. */
export function subscribeWidgetAutoRefresh(listener: () => void): () => void {
  autoRefreshListeners.add(listener);
  if (pendingAutoRefresh) {
    listener();
  }
  return () => {
    autoRefreshListeners.delete(listener);
  };
}

/** Returns true once when a widget refresh was requested. */
export function consumeWidgetAutoRefresh(): boolean {
  if (!pendingAutoRefresh) {
    return false;
  }
  pendingAutoRefresh = false;
  return true;
}

export function openPortfolioIfReady() {
  if (!pendingPortfolioOpen || !navigationRef.isReady()) {
    return;
  }
  pendingPortfolioOpen = false;
  navigationRef.dispatch(
    CommonActions.navigate({
      name: 'MainTabs',
      params: {screen: 'Portfolio'},
    }),
  );
}

/** Subscribe to soft Yenile highlight after opening from valuation notification. */
export function subscribePortfolioRefreshNudge(
  listener: (active: boolean) => void,
): () => void {
  refreshNudgeListeners.add(listener);
  if (pendingRefreshNudge) {
    listener(true);
  }
  return () => {
    refreshNudgeListeners.delete(listener);
  };
}

export function clearPortfolioRefreshNudge() {
  if (!pendingRefreshNudge) {
    return;
  }
  emitRefreshNudge(false);
}
