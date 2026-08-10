import {
  CommonActions,
  createNavigationContainerRef,
} from '@react-navigation/native';
import type {RootStackParamList} from './types';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

let pendingPortfolioOpen = false;
let pendingRefreshNudge = false;
const refreshNudgeListeners = new Set<(active: boolean) => void>();

function emitRefreshNudge(active: boolean) {
  pendingRefreshNudge = active;
  refreshNudgeListeners.forEach(listener => listener(active));
}

export function requestOpenPortfolio(options?: {refreshNudge?: boolean}) {
  pendingPortfolioOpen = true;
  if (options?.refreshNudge !== false) {
    emitRefreshNudge(true);
  }
  openPortfolioIfReady();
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
