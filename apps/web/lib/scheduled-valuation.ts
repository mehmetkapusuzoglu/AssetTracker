import {
  convertToTry,
  fetchBulkMarketPrices,
  loadTryPivotRates,
} from '@/lib/bulk-market-prices';
import {
  getAdminDb,
  USERS_COLLECTION,
  USER_ASSETS_COLLECTION,
} from '@/lib/firebase/admin';
import {
  isSameCalendarDay,
  localCalendarDateKey,
  type UserRole,
} from '@/lib/firebase/types';
import { dailyValuationLimitFor, canUseScheduledValuationReminder } from '@/lib/membership';

export type ScheduledValuationResult = {
  ok: true;
  previousValue: number;
  currentValue: number;
  change: number;
  changePercent: number;
  assetCount: number;
  pricedCount: number;
  firstRun: boolean;
  title: string;
  body: string;
};

export type ScheduledValuationError = {
  ok: false;
  code:
    | 'no_assets'
    | 'quota_exceeded'
    | 'not_approved'
    | 'not_eligible'
    | 'no_prices'
    | 'error';
  message: string;
};

function formatTry(value: number, locale = 'tr-TR'): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: 'TRY',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${value.toFixed(2)} ₺`;
  }
}

function buildNotificationCopy(input: {
  currentValue: number;
  change: number;
  changePercent: number;
  firstRun: boolean;
  locale: 'tr' | 'en';
}): { title: string; body: string } {
  const { currentValue, change, changePercent, firstRun, locale } = input;
  const nfLocale = locale === 'en' ? 'en-US' : 'tr-TR';
  const total = formatTry(currentValue, nfLocale);
  if (firstRun) {
    return {
      title: locale === 'en' ? 'Portfolio valued' : 'Portföy değerleme',
      body:
        locale === 'en'
          ? `Total: ${total}. Next reminder will include the change.`
          : `Toplam: ${total}. Sonraki hatırlatmada değişim de gösterilecek.`,
    };
  }
  const changeLabel = `${change > 0 ? '+' : change < 0 ? '-' : ''}${formatTry(
    Math.abs(change),
    nfLocale,
  )}`;
  const sign = change > 0 ? '+' : '';
  const pct = `${sign}${changePercent.toFixed(2)}%`;
  return {
    title: locale === 'en' ? 'Portfolio update' : 'Portföy güncelleme',
    body:
      locale === 'en'
        ? `Total ${total} · Change ${changeLabel} (${pct})`
        : `Toplam ${total} · Değişim ${changeLabel} (${pct})`,
  };
}

export async function runScheduledValuationForUser(
  uid: string,
  options?: { locale?: 'tr' | 'en'; consumeQuota?: boolean },
): Promise<ScheduledValuationResult | ScheduledValuationError> {
  const locale = options?.locale === 'en' ? 'en' : 'tr';
  const consumeQuota = options?.consumeQuota !== false;

  try {
    const db = getAdminDb();
    const userRef = db.collection(USERS_COLLECTION).doc(uid);
    const userSnap = await userRef.get();
    if (!userSnap.exists) {
      return { ok: false, code: 'not_approved', message: 'Profile not found' };
    }
    const user = userSnap.data() as Record<string, unknown>;
    const role = (user.role as UserRole) || 'user';
    const status = String(user.status || 'pending');
    const isAdmin = role === 'admin';
    if (!canUseScheduledValuationReminder(role, { isAdmin })) {
      return {
        ok: false,
        code: 'not_eligible',
        message: 'Scheduled valuation is available for Premium and Admin only',
      };
    }
    if (!isAdmin && status !== 'approved') {
      return {
        ok: false,
        code: 'not_approved',
        message: 'Account must be approved for cloud valuation',
      };
    }

    const limit = dailyValuationLimitFor(role, {
      isAdmin,
      isPendingOrGuest: status !== 'approved' && !isAdmin,
    });
    const lastRefresh = (user.lastPriceRefreshAt as string) || null;
    const usedToday = isSameCalendarDay(lastRefresh)
      ? Number(user.priceRefreshCount) || 0
      : 0;
    if (Number.isFinite(limit) && usedToday >= limit) {
      return {
        ok: false,
        code: 'quota_exceeded',
        message: 'Daily valuation limit reached',
      };
    }

    const assetsSnap = await userRef.collection(USER_ASSETS_COLLECTION).get();
    const assets = assetsSnap.docs.map((doc) => doc.data() as Record<string, unknown>);
    if (assets.length === 0) {
      return {
        ok: false,
        code: 'no_assets',
        message: 'No cloud portfolio assets. Sync from the app first.',
      };
    }

    const bulkAssets = assets
      .map((a) => ({
        type: String(a.type || ''),
        symbol: String(a.symbol || ''),
        quantity: Number(a.quantity) || 0,
      }))
      .filter((a) => a.type && a.symbol && a.quantity > 0);

    if (bulkAssets.length === 0) {
      return { ok: false, code: 'no_assets', message: 'No valid assets to value' };
    }

    const [{ prices }, rates] = await Promise.all([
      fetchBulkMarketPrices(bulkAssets),
      loadTryPivotRates(),
    ]);

    const priceMap = new Map(
      prices.map((p) => [`${p.type.toUpperCase()}:${p.symbol.toUpperCase()}`, p]),
    );

    let currentValue = 0;
    let pricedCount = 0;
    for (const asset of bulkAssets) {
      const quote = priceMap.get(`${asset.type.toUpperCase()}:${asset.symbol.toUpperCase()}`);
      if (!quote) continue;
      const unitTry = convertToTry(quote.price.value, quote.price.currency, rates);
      currentValue += unitTry * asset.quantity;
      pricedCount += 1;
    }

    if (pricedCount === 0) {
      return { ok: false, code: 'no_prices', message: 'Could not fetch market prices' };
    }

    const previousRaw = user.lastValuationTotalTRY;
    const previousValue =
      typeof previousRaw === 'number' && Number.isFinite(previousRaw)
        ? previousRaw
        : null;
    const firstRun = previousValue === null;
    const previous = previousValue ?? currentValue;
    const change = currentValue - previous;
    const changePercent =
      previous !== 0 ? (change / Math.abs(previous)) * 100 : 0;

    const copy = buildNotificationCopy({
      currentValue,
      change,
      changePercent,
      firstRun,
      locale,
    });

    const nowIso = new Date().toISOString();
    const todayKey = localCalendarDateKey();
    const nextCount = isSameCalendarDay(lastRefresh) ? usedToday + (consumeQuota ? 1 : 0) : consumeQuota ? 1 : usedToday;

    const patch: Record<string, unknown> = {
      lastValuationTotalTRY: currentValue,
      lastValuationAt: nowIso,
      updatedAt: nowIso,
    };
    if (consumeQuota) {
      patch.lastPriceRefreshAt = nowIso;
      patch.priceRefreshCount = nextCount;
      // Keep calendar key alignment for clients that store date keys
      patch.lastValuationDayKey = todayKey;
    }
    await userRef.set(patch, { merge: true });

    return {
      ok: true,
      previousValue: previous,
      currentValue,
      change,
      changePercent,
      assetCount: bulkAssets.length,
      pricedCount,
      firstRun,
      title: copy.title,
      body: copy.body,
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('runScheduledValuationForUser', uid, error);
    return { ok: false, code: 'error', message };
  }
}
