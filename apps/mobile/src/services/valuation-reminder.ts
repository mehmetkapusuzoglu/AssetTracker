import {AppState, Platform, type AppStateStatus} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import notifee, {
  AndroidImportance,
  AndroidNotificationSetting,
  EventType,
  type Event,
  RepeatFrequency,
  TimestampTrigger,
  TriggerType,
} from '@notifee/react-native';
import {STORAGE_KEYS} from '@/config';
import {fetchFromApi} from '@/services/api-url';
import {upsertProfileViaApi} from '@/services/auth-api';
import {isSameCalendarDay} from '@/types';
import {requestOpenPortfolio} from '@/navigation/navigationRef';
import {canUseScheduledValuationReminder} from '@/utils/membership';

export const VALUATION_REMINDER_ID = 'daily-valuation-reminder';
export const VALUATION_RESULT_ID = 'valuation-reminder-result';
const CHANNEL_ID = 'portfolio-reminders';
const DATA_OPEN = 'portfolio';

export type ReminderFrequency = 'daily' | 'weekly';

export type ValuationReminderPrefs = {
  enabled: boolean;
  /** 0–23 */
  hour: number;
  /** 0–59 */
  minute: number;
  frequency: ReminderFrequency;
  /** 0=Sunday … 6=Saturday (Date.getDay()) — used when frequency is weekly */
  weekday: number;
};

export const DEFAULT_VALUATION_REMINDER_PREFS: ValuationReminderPrefs = {
  enabled: false,
  hour: 10,
  minute: 0,
  frequency: 'daily',
  weekday: 1,
};

/** Serialize schedule calls so overlapping init/hydrate/settings don't cancel each other. */
let scheduleChain: Promise<unknown> = Promise.resolve();

function enqueueSchedule<T>(run: () => Promise<T>): Promise<T> {
  const next = scheduleChain.then(run, run);
  scheduleChain = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

function clampHour(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_VALUATION_REMINDER_PREFS.hour;
  return Math.min(23, Math.max(0, Math.trunc(value)));
}

function clampMinute(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_VALUATION_REMINDER_PREFS.minute;
  return Math.min(59, Math.max(0, Math.trunc(value)));
}

function clampWeekday(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_VALUATION_REMINDER_PREFS.weekday;
  return Math.min(6, Math.max(0, Math.trunc(value)));
}

function normalizePrefs(
  partial?: Partial<ValuationReminderPrefs> | null,
): ValuationReminderPrefs {
  return {
    enabled: partial?.enabled ?? DEFAULT_VALUATION_REMINDER_PREFS.enabled,
    hour: clampHour(partial?.hour ?? DEFAULT_VALUATION_REMINDER_PREFS.hour),
    minute: clampMinute(
      partial?.minute ?? DEFAULT_VALUATION_REMINDER_PREFS.minute,
    ),
    frequency:
      partial?.frequency === 'weekly' || partial?.frequency === 'daily'
        ? partial.frequency
        : DEFAULT_VALUATION_REMINDER_PREFS.frequency,
    weekday: clampWeekday(
      partial?.weekday ?? DEFAULT_VALUATION_REMINDER_PREFS.weekday,
    ),
  };
}

export function formatReminderTime(hour: number, minute: number): string {
  return `${String(clampHour(hour)).padStart(2, '0')}:${String(
    clampMinute(minute),
  ).padStart(2, '0')}`;
}

export async function getValuationReminderPrefs(): Promise<ValuationReminderPrefs> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.valuationReminderPrefs);
    if (!raw) {
      return {...DEFAULT_VALUATION_REMINDER_PREFS};
    }
    return normalizePrefs(JSON.parse(raw) as Partial<ValuationReminderPrefs>);
  } catch {
    return {...DEFAULT_VALUATION_REMINDER_PREFS};
  }
}

async function fetchReminderEligibility(): Promise<boolean> {
  try {
    const token = await AsyncStorage.getItem(STORAGE_KEYS.authToken);
    if (!token) return false;
    const response = await fetchFromApi('/api/auth/profile', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });
    if (!response.ok) return false;
    const data = await response.json();
    const role = data?.profile?.role as string | undefined;
    return canUseScheduledValuationReminder(role, {
      isAdmin: role === 'admin',
    });
  } catch {
    return false;
  }
}

export async function setValuationReminderPrefs(
  next: Partial<ValuationReminderPrefs>,
): Promise<ValuationReminderPrefs> {
  const merged = normalizePrefs({
    ...(await getValuationReminderPrefs()),
    ...next,
  });

  if (merged.enabled) {
    const eligible = await fetchReminderEligibility();
    if (!eligible) {
      const disabled = {...merged, enabled: false};
      await AsyncStorage.setItem(
        STORAGE_KEYS.valuationReminderPrefs,
        JSON.stringify(disabled),
      );
      await cancelReminderNotifications();
      await syncReminderPrefsToServer(disabled);
      return disabled;
    }

    const {allowed} = await ensurePermissions({request: true});
    if (!allowed) {
      const disabled = {...merged, enabled: false};
      await AsyncStorage.setItem(
        STORAGE_KEYS.valuationReminderPrefs,
        JSON.stringify(disabled),
      );
      await cancelReminderNotifications();
      await syncReminderPrefsToServer(disabled);
      return disabled;
    }
  }

  await AsyncStorage.setItem(
    STORAGE_KEYS.valuationReminderPrefs,
    JSON.stringify(merged),
  );
  const scheduled = await scheduleNextValuationReminder(merged);
  if (merged.enabled && !scheduled) {
    // Prefer leaving prefs on so a later auth/foreground pass can arm the trigger.
    console.warn(
      '[valuation-reminder] prefs saved but OS trigger was not created',
    );
  }
  await syncReminderPrefsToServer(merged);
  return merged;
}

async function syncReminderPrefsToServer(
  prefs: ValuationReminderPrefs,
): Promise<void> {
  try {
    const token = await AsyncStorage.getItem(STORAGE_KEYS.authToken);
    if (!token) return;
    let timezone = 'Europe/Istanbul';
    try {
      timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || timezone;
    } catch {
      // ignore
    }
    await upsertProfileViaApi(token, {
      valuationReminder: {
        enabled: prefs.enabled,
        hour: prefs.hour,
        minute: prefs.minute,
        frequency: prefs.frequency,
        weekday: prefs.weekday,
        timezone,
      },
    });
  } catch (e) {
    console.warn('[valuation-reminder] prefs sync failed', e);
  }
}

/** Apply reminder prefs from cloud profile (login / profile refresh). */
export async function hydrateValuationReminderFromProfile(
  reminder?: {
    enabled?: boolean;
    hour?: number;
    minute?: number;
    frequency?: ReminderFrequency;
    weekday?: number;
  } | null,
): Promise<void> {
  if (!reminder) return;
  const eligible = await fetchReminderEligibility();
  const merged = normalizePrefs({
    ...(await getValuationReminderPrefs()),
    enabled: eligible ? reminder.enabled : false,
    hour: reminder.hour,
    minute: reminder.minute,
    frequency: reminder.frequency,
    weekday: reminder.weekday,
  });
  await AsyncStorage.setItem(
    STORAGE_KEYS.valuationReminderPrefs,
    JSON.stringify(merged),
  );
  if (!eligible && reminder.enabled) {
    await syncReminderPrefsToServer(merged);
  }
  await scheduleNextValuationReminder(merged);
}

export function localDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function hasCloudValuedToday(): Promise<boolean> {
  try {
    const token = await AsyncStorage.getItem(STORAGE_KEYS.authToken);
    if (!token) return false;
    const response = await fetchFromApi('/api/auth/profile', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });
    if (!response.ok) return false;
    const data = await response.json();
    return isSameCalendarDay(data?.profile?.lastPriceRefreshAt);
  } catch {
    return false;
  }
}

/** True if this device or the signed-in cloud profile already valued today. */
export async function hasValuedToday(): Promise<boolean> {
  const stored = await AsyncStorage.getItem(STORAGE_KEYS.lastValuationDate);
  if (stored === localDateKey()) return true;
  const cloud = await hasCloudValuedToday();
  if (cloud) {
    await AsyncStorage.setItem(STORAGE_KEYS.lastValuationDate, localDateKey());
  }
  return cloud;
}

async function cancelReminderNotifications(): Promise<void> {
  try {
    await notifee.cancelTriggerNotification(VALUATION_REMINDER_ID);
  } catch {
    // ignore
  }
  try {
    await notifee.cancelNotification(VALUATION_REMINDER_ID);
  } catch {
    // ignore
  }
}

export async function markValuationDoneToday(): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.lastValuationDate, localDateKey());
  await cancelReminderNotifications();
  await scheduleNextValuationReminder();
}

/** When web (or another device) refreshes prices, drop today's local reminder. */
export async function syncValuationReminderFromProfile(
  lastPriceRefreshAt?: string | null,
): Promise<void> {
  if (!isSameCalendarDay(lastPriceRefreshAt)) return;
  const stored = await AsyncStorage.getItem(STORAGE_KEYS.lastValuationDate);
  if (stored === localDateKey()) {
    // Keep tomorrow (or next weekly slot) armed after canceling today's trigger.
    await cancelReminderNotifications();
    await scheduleNextValuationReminder();
    return;
  }
  await markValuationDoneToday();
}

function atLocalTime(base: Date, hour: number, minute: number): Date {
  const next = new Date(base);
  next.setSeconds(0, 0);
  next.setHours(hour, minute, 0, 0);
  return next;
}

/**
 * Next fire time from prefs. If `skipIfValuedToday` and already valued today,
 * move past today's slot (daily → tomorrow, weekly → next week).
 */
export function nextReminderFireAt(
  prefs: ValuationReminderPrefs,
  options?: {now?: Date; valuedToday?: boolean},
): Date {
  const now = options?.now ?? new Date();
  const valuedToday = options?.valuedToday ?? false;
  const hour = clampHour(prefs.hour);
  const minute = clampMinute(prefs.minute);

  if (prefs.frequency === 'weekly') {
    const weekday = clampWeekday(prefs.weekday);
    const candidate = atLocalTime(now, hour, minute);
    let dayDelta = (weekday - candidate.getDay() + 7) % 7;
    if (
      dayDelta === 0 &&
      (now.getTime() >= candidate.getTime() || valuedToday)
    ) {
      dayDelta = 7;
    }
    candidate.setDate(candidate.getDate() + dayDelta);
    return candidate;
  }

  const todaySlot = atLocalTime(now, hour, minute);
  if (now.getTime() < todaySlot.getTime() && !valuedToday) {
    return todaySlot;
  }
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return atLocalTime(tomorrow, hour, minute);
}

async function reminderCopy(prefs: ValuationReminderPrefs): Promise<{
  title: string;
  body: string;
}> {
  const time = formatReminderTime(prefs.hour, prefs.minute);
  let lang = 'tr';
  try {
    lang = (await AsyncStorage.getItem(STORAGE_KEYS.language)) || 'tr';
  } catch {
    // ignore
  }
  const en = lang === 'en';
  if (prefs.frequency === 'weekly') {
    return {
      title: 'Asset Tracker',
      body: en
        ? `Weekly portfolio reminder (${time}): check your latest P&L.`
        : `Haftalık portföy hatırlatması (${time}): güncel kar/zarar durumunu kontrol et.`,
    };
  }
  return {
    title: 'Asset Tracker',
    body: en
      ? `Daily portfolio reminder (${time}): check your latest P&L.`
      : `Günlük portföy hatırlatması (${time}): güncel kar/zarar durumunu kontrol et.`,
  };
}

async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') {
    return;
  }
  await notifee.createChannel({
    id: CHANNEL_ID,
    name: 'Portföy hatırlatmaları',
    importance: AndroidImportance.HIGH,
  });
}

async function ensurePermissions(options?: {
  request?: boolean;
}): Promise<{
  allowed: boolean;
  useExactAlarm: boolean;
}> {
  const settings = options?.request
    ? await notifee.requestPermission()
    : await notifee.getNotificationSettings();
  if (settings.authorizationStatus < 1) {
    return {allowed: false, useExactAlarm: false};
  }

  if (Platform.OS === 'android') {
    const current = await notifee.getNotificationSettings();
    return {
      allowed: true,
      useExactAlarm:
        current.android.alarm === AndroidNotificationSetting.ENABLED,
    };
  }
  return {allowed: true, useExactAlarm: false};
}

async function scheduleNextValuationReminderInternal(
  prefsOverride?: ValuationReminderPrefs,
): Promise<boolean> {
  try {
    const prefs = prefsOverride ?? (await getValuationReminderPrefs());

    if (!prefs.enabled) {
      await cancelReminderNotifications();
      return true;
    }

    const eligible = await fetchReminderEligibility();
    if (!eligible) {
      // Do not wipe OS triggers or force-disable prefs here: init can race auth
      // and a transient API miss would leave reminders permanently off.
      console.warn(
        '[valuation-reminder] skip schedule: not eligible (auth/plan)',
      );
      return false;
    }

    // When already enabled, only check status — don't re-prompt on every schedule.
    const {allowed, useExactAlarm} = await ensurePermissions({request: false});
    if (!allowed) {
      console.warn(
        '[valuation-reminder] skip schedule: notification permission denied',
      );
      return false;
    }
    await ensureChannel();

    const valuedToday = await hasValuedToday();
    const fireAt = nextReminderFireAt(prefs, {valuedToday});
    // Notifee rejects timestamps that are not strictly in the future.
    const timestamp = Math.max(fireAt.getTime(), Date.now() + 2_000);
    const copy = await reminderCopy(prefs);

    // Cancel only once we are ready to replace with a valid trigger.
    await cancelReminderNotifications();

    const trigger: TimestampTrigger = {
      type: TriggerType.TIMESTAMP,
      timestamp,
      // Reschedule on deliver so daily/weekly + “already valued” stay accurate.
      repeatFrequency: RepeatFrequency.NONE,
      // Prefer AlarmManager on Android; exact when permitted, otherwise inexact idle.
      ...(Platform.OS === 'android'
        ? {alarmManager: {allowWhileIdle: true}}
        : {}),
    };

    await notifee.createTriggerNotification(
      {
        id: VALUATION_REMINDER_ID,
        title: copy.title,
        body: copy.body,
        data: {open: DATA_OPEN},
        android: {
          channelId: CHANNEL_ID,
          pressAction: {id: 'default'},
          importance: AndroidImportance.HIGH,
        },
        ios: {
          sound: 'default',
        },
      },
      trigger,
    );

    if (__DEV__) {
      console.log('[valuation-reminder] scheduled', new Date(timestamp).toISOString(), {
        valuedToday,
        useExactAlarm,
        hour: prefs.hour,
        minute: prefs.minute,
      });
    }
    return true;
  } catch (e) {
    console.warn('[valuation-reminder] schedule failed', e);
    return false;
  }
}

export async function scheduleNextValuationReminder(
  prefsOverride?: ValuationReminderPrefs,
): Promise<boolean> {
  return enqueueSchedule(() => scheduleNextValuationReminderInternal(prefsOverride));
}

function handleNotificationOpen(data?: Record<string, string>): void {
  if (data?.open === DATA_OPEN) {
    requestOpenPortfolio({refreshNudge: true});
  }
}

async function runServerValuationAndNotify(): Promise<boolean> {
  try {
    const token = await AsyncStorage.getItem(STORAGE_KEYS.authToken);
    if (!token) return false;
    let locale: 'tr' | 'en' = 'tr';
    try {
      const lang = await AsyncStorage.getItem(STORAGE_KEYS.language);
      if (lang === 'en') locale = 'en';
    } catch {
      // ignore
    }

    const response = await fetchFromApi('/api/valuation/scheduled', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({locale}),
    });

    const data = (await response.json().catch(() => null)) as {
      ok?: boolean;
      title?: string;
      body?: string;
      code?: string;
      message?: string;
    } | null;

    await ensureChannel();

    if (response.ok && data?.ok && data.title && data.body) {
      await notifee.displayNotification({
        id: VALUATION_RESULT_ID,
        title: data.title,
        body: data.body,
        data: {open: DATA_OPEN},
        android: {
          channelId: CHANNEL_ID,
          pressAction: {id: 'default'},
        },
        ios: {sound: 'default'},
      });
      await AsyncStorage.setItem(STORAGE_KEYS.lastValuationDate, localDateKey());
      return true;
    }

    if (data?.code === 'quota_exceeded') {
      await notifee.displayNotification({
        id: VALUATION_RESULT_ID,
        title: 'Asset Tracker',
        body:
          locale === 'en'
            ? 'Daily valuation limit reached. Try again tomorrow.'
            : 'Günlük değerleme hakkınız bitti. Yarın tekrar deneyin.',
        data: {open: DATA_OPEN},
        android: {
          channelId: CHANNEL_ID,
          pressAction: {id: 'default'},
        },
        ios: {sound: 'default'},
      });
      return true;
    }

    if (data?.code === 'not_eligible') {
      const disabled = {
        ...(await getValuationReminderPrefs()),
        enabled: false,
      };
      await AsyncStorage.setItem(
        STORAGE_KEYS.valuationReminderPrefs,
        JSON.stringify(disabled),
      );
      await cancelReminderNotifications();
      await syncReminderPrefsToServer(disabled);
      return true;
    }

    return false;
  } catch (e) {
    console.warn('[valuation-reminder] server valuation failed', e);
    return false;
  }
}

export async function flushPendingValuationNotification(): Promise<void> {
  try {
    const token = await AsyncStorage.getItem(STORAGE_KEYS.authToken);
    if (!token) return;
    const response = await fetchFromApi('/api/auth/profile', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });
    if (!response.ok) return;
    const data = await response.json();
    const pending = data?.profile?.pendingValuationNotification;
    if (!pending?.title || !pending?.body) return;

    await ensureChannel();
    await notifee.displayNotification({
      id: VALUATION_RESULT_ID,
      title: String(pending.title),
      body: String(pending.body),
      data: {open: DATA_OPEN},
      android: {
        channelId: CHANNEL_ID,
        pressAction: {id: 'default'},
      },
      ios: {sound: 'default'},
    });
    await upsertProfileViaApi(token, {
      clearPendingValuationNotification: true,
    });
  } catch (e) {
    console.warn('[valuation-reminder] flush pending failed', e);
  }
}

async function onReminderEvent({type, detail}: Event): Promise<void> {
  if (
    type === EventType.DELIVERED &&
    detail.notification?.id === VALUATION_REMINDER_ID
  ) {
    const valued = await runServerValuationAndNotify();
    if (!valued) {
      // Keep the static reminder visible if server valuation could not run.
      const stillValuedToday = await hasValuedToday();
      if (stillValuedToday) {
        await cancelReminderNotifications();
      }
    } else {
      await cancelReminderNotifications();
    }
    await scheduleNextValuationReminder();
    return;
  }
  if (type === EventType.PRESS) {
    handleNotificationOpen(
      detail.notification?.data as Record<string, string> | undefined,
    );
  }
}

export async function initValuationReminders(): Promise<() => void> {
  await scheduleNextValuationReminder();
  void flushPendingValuationNotification();

  const initial = await notifee.getInitialNotification();
  if (initial?.notification?.data) {
    handleNotificationOpen(initial.notification.data as Record<string, string>);
  }

  const unsubscribe = notifee.onForegroundEvent(event => {
    void onReminderEvent(event);
  });

  const onAppState = (state: AppStateStatus) => {
    if (state === 'active') {
      void scheduleNextValuationReminder();
      void flushPendingValuationNotification();
    }
  };
  const appSub = AppState.addEventListener('change', onAppState);

  return () => {
    unsubscribe();
    appSub.remove();
  };
}

export function registerValuationReminderBackgroundHandler(): void {
  notifee.onBackgroundEvent(async event => {
    await onReminderEvent(event);
  });
}
