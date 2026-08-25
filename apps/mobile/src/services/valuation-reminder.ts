import {Platform} from 'react-native';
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
import {isSameCalendarDay} from '@/types';
import {requestOpenPortfolio} from '@/navigation/navigationRef';

export const VALUATION_REMINDER_ID = 'daily-valuation-reminder';
const CHANNEL_ID = 'portfolio-reminders';
const DATA_OPEN = 'portfolio';

const TITLE = 'Asset Tracker';
const BODY =
  'Portföyün bugün ne durumda? Güncel kar/zarar durumunu hemen kontrol et.';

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

export async function markValuationDoneToday(): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.lastValuationDate, localDateKey());
  try {
    await notifee.cancelTriggerNotification(VALUATION_REMINDER_ID);
    await notifee.cancelNotification(VALUATION_REMINDER_ID);
  } catch {
    // ignore cancel errors
  }
  await scheduleNextValuationReminder();
}

/** When web (or another device) refreshes prices, drop today's local noon reminder. */
export async function syncValuationReminderFromProfile(
  lastPriceRefreshAt?: string | null,
): Promise<void> {
  if (!isSameCalendarDay(lastPriceRefreshAt)) return;
  const stored = await AsyncStorage.getItem(STORAGE_KEYS.lastValuationDate);
  if (stored === localDateKey()) {
    try {
      await notifee.cancelTriggerNotification(VALUATION_REMINDER_ID);
      await notifee.cancelNotification(VALUATION_REMINDER_ID);
    } catch {
      // ignore
    }
    return;
  }
  await markValuationDoneToday();
}

function nextEligibleNoon(valuedToday: boolean): Date {
  const now = new Date();
  const noon = new Date(now);
  noon.setHours(12, 0, 0, 0);

  if (valuedToday || now.getTime() >= noon.getTime()) {
    noon.setDate(noon.getDate() + 1);
  }
  return noon;
}

async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') {
    return;
  }
  await notifee.createChannel({
    id: CHANNEL_ID,
    name: 'Portföy hatırlatmaları',
    importance: AndroidImportance.DEFAULT,
  });
}

async function ensurePermissions(): Promise<{
  allowed: boolean;
  useExactAlarm: boolean;
}> {
  const settings = await notifee.requestPermission();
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

export async function scheduleNextValuationReminder(): Promise<void> {
  try {
    const {allowed, useExactAlarm} = await ensurePermissions();
    if (!allowed) {
      return;
    }
    await ensureChannel();

    const valuedToday = await hasValuedToday();
    const fireAt = nextEligibleNoon(valuedToday);

    try {
      await notifee.cancelTriggerNotification(VALUATION_REMINDER_ID);
    } catch {
      // ignore
    }

    const trigger: TimestampTrigger = {
      type: TriggerType.TIMESTAMP,
      timestamp: fireAt.getTime(),
      repeatFrequency: RepeatFrequency.NONE,
      ...(useExactAlarm
        ? {alarmManager: {allowWhileIdle: true}}
        : {}),
    };

    await notifee.createTriggerNotification(
      {
        id: VALUATION_REMINDER_ID,
        title: TITLE,
        body: BODY,
        data: {open: DATA_OPEN},
        android: {
          channelId: CHANNEL_ID,
          pressAction: {id: 'default'},
        },
        ios: {
          sound: 'default',
        },
      },
      trigger,
    );
  } catch (e) {
    console.warn('[valuation-reminder] schedule failed', e);
  }
}

function handleNotificationOpen(data?: Record<string, string>): void {
  if (data?.open === DATA_OPEN) {
    requestOpenPortfolio({refreshNudge: true});
  }
}

async function onReminderEvent({type, detail}: Event): Promise<void> {
  if (
    type === EventType.DELIVERED &&
    detail.notification?.id === VALUATION_REMINDER_ID
  ) {
    // Local noon alarm cannot see web activity until JS runs — dismiss if
    // Firestore already has today's lastPriceRefreshAt.
    const valued = await hasValuedToday();
    if (valued) {
      try {
        await notifee.cancelNotification(VALUATION_REMINDER_ID);
      } catch {
        // ignore
      }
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

  const initial = await notifee.getInitialNotification();
  if (initial?.notification?.data) {
    handleNotificationOpen(initial.notification.data as Record<string, string>);
  }

  const unsubscribe = notifee.onForegroundEvent(event => {
    void onReminderEvent(event);
  });

  return unsubscribe;
}

export function registerValuationReminderBackgroundHandler(): void {
  notifee.onBackgroundEvent(async event => {
    await onReminderEvent(event);
  });
}
