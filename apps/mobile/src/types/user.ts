/** Ported from apps/web/lib/firebase/types.ts */

export type UserRole = 'user' | 'userEssentials' | 'userPremium' | 'admin';
export type UserStatus = 'pending' | 'approved' | 'rejected';

export type ValuationReminderProfile = {
  enabled: boolean;
  hour: number;
  minute: number;
  frequency: 'daily' | 'weekly';
  weekday: number;
  timezone?: string;
};

export type UserProfile = {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  status: UserStatus;
  createdAt?: string;
  updatedAt?: string;
  lastPriceRefreshAt?: string | null;
  /** Daily valuation count for the calendar day of lastPriceRefreshAt. */
  priceRefreshCount?: number | null;
  valuationReminder?: ValuationReminderProfile | null;
  lastValuationTotalTRY?: number | null;
  lastValuationAt?: string | null;
  pendingValuationNotification?: {
    title: string;
    body: string;
    createdAt?: string;
    currentValue?: number;
    change?: number;
  } | null;
};

export const PENDING_MAX_ASSETS = 5;

/** Local calendar date key YYYY-MM-DD (not UTC / not rolling 24h). */
export function localCalendarDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** True when isoOrDateKey falls on the same local calendar day as `date`. */
export function isSameCalendarDay(
  isoOrDateKey?: string | null,
  date = new Date(),
): boolean {
  if (!isoOrDateKey) return false;
  const todayKey = localCalendarDateKey(date);
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoOrDateKey)) {
    return isoOrDateKey === todayKey;
  }
  const a = new Date(isoOrDateKey);
  if (Number.isNaN(a.getTime())) return false;
  return localCalendarDateKey(a) === todayKey;
}
