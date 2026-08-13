/**
 * Cross-browser notification helpers (Chrome, Firefox, Edge, Safari).
 * - Promise + legacy callback permission APIs
 * - Service Worker showNotification with Notification() fallback
 * - Secure-context checks and unsupported-option stripping
 */

export interface NotificationOptions {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  tag?: string;
  requireInteraction?: boolean;
  data?: any;
  silent?: boolean;
  vibrate?: number[];
}

export type NotificationSupportReason =
  | 'ok'
  | 'unsupported'
  | 'insecure'
  | 'denied'
  | 'default'
  | 'granted';

const DEFAULT_ICON = '/icon-192x192.png';

/** True when Notification.requestPermission returns a Promise (modern browsers). */
function permissionApiUsesPromise(): boolean {
  try {
    // Legacy Safari: requestPermission(callback) → length === 1
    // Modern: requestPermission() → Promise, length === 0
    return typeof Notification !== 'undefined' && Notification.requestPermission.length === 0;
  } catch {
    return false;
  }
}

export function isNotificationApiAvailable(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function isSecureNotificationContext(): boolean {
  if (typeof window === 'undefined') return false;
  // Browsers require secure context except some localhost exceptions
  return Boolean(window.isSecureContext);
}

export function getNotificationSupportStatus(): NotificationSupportReason {
  if (!isNotificationApiAvailable()) return 'unsupported';
  if (!isSecureNotificationContext()) return 'insecure';
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  return 'default';
}

/**
 * Request notification permission from the user.
 * Must be called from a user gesture (click) for Safari / Firefox.
 */
export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!isNotificationApiAvailable()) {
    console.warn('This browser does not support notifications');
    return 'denied';
  }

  if (!isSecureNotificationContext()) {
    console.warn('Notifications require a secure context (HTTPS or localhost)');
    return 'denied';
  }

  if (Notification.permission === 'granted') {
    return 'granted';
  }

  if (Notification.permission === 'denied') {
    return 'denied';
  }

  try {
    if (permissionApiUsesPromise()) {
      const permission = await Notification.requestPermission();
      return permission;
    }

    // Legacy callback-based API (older Safari)
    return await new Promise<NotificationPermission>((resolve) => {
      Notification.requestPermission((permission) => {
        resolve(permission);
      });
    });
  } catch (error) {
    console.error('Notification.requestPermission failed:', error);
    // Fall back to reading current permission after a failed request
    try {
      return Notification.permission;
    } catch {
      return 'denied';
    }
  }
}

/**
 * Check if notifications are supported and permitted
 */
export function canSendNotifications(): boolean {
  return (
    isNotificationApiAvailable() &&
    isSecureNotificationContext() &&
    Notification.permission === 'granted'
  );
}

/**
 * Register service worker for push / showNotification
 */
export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    console.warn('Service workers are not supported');
    return null;
  }

  if (!isSecureNotificationContext()) {
    console.warn('Service workers require a secure context');
    return null;
  }

  try {
    const existing = await navigator.serviceWorker.getRegistration('/');
    if (existing) {
      await navigator.serviceWorker.ready;
      return existing;
    }

    const registration = await navigator.serviceWorker.register('/service-worker.js', {
      scope: '/',
    });
    await navigator.serviceWorker.ready;
    console.log('Service Worker registered:', registration);
    return registration;
  } catch (error) {
    console.error('Service Worker registration failed:', error);
    return null;
  }
}

function buildShowOptions(options: NotificationOptions): NotificationOptions & Record<string, unknown> {
  // Prefer PNG icons — SVG is unreliable outside Chromium
  const base: NotificationOptions & Record<string, unknown> = {
    body: options.body,
    icon: options.icon || DEFAULT_ICON,
    badge: options.badge || DEFAULT_ICON,
    tag: options.tag || 'default',
    requireInteraction: options.requireInteraction ?? false,
    data: options.data || {},
  };

  if (options.silent !== undefined) {
    base.silent = options.silent;
  }

  // vibrate is not supported everywhere; only include when the Vibration API exists
  if (options.vibrate && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    base.vibrate = options.vibrate;
  }

  return base;
}

/**
 * Show a notification via Service Worker when possible, else Notification constructor.
 */
export async function showBrowserNotification(options: NotificationOptions): Promise<void> {
  if (!canSendNotifications()) {
    console.warn('Cannot show notification — missing support or permission');
    return;
  }

  const showOptions = buildShowOptions(options);

  // Prefer SW path (required/preferred on many mobile browsers & Safari)
  try {
    const registration = await registerServiceWorker();
    if (registration?.showNotification) {
      await registration.showNotification(options.title, showOptions);
      return;
    }
  } catch (error) {
    console.warn('Service Worker showNotification failed, falling back:', error);
  }

  // Fallback: direct Notification API (desktop Chrome/Firefox/Edge)
  try {
    const notification = new Notification(options.title, showOptions);
    notification.onclick = () => {
      try {
        window.focus();
      } catch {
        /* ignore */
      }
      notification.close();
      if (options.data?.url && typeof options.data.url === 'string') {
        window.location.href = options.data.url;
      }
    };
  } catch (error) {
    console.error('Notification constructor failed:', error);
    throw error;
  }
}

/**
 * Send a browser notification
 */
export async function sendNotification(options: NotificationOptions): Promise<void> {
  const permission = await requestNotificationPermission();
  if (permission !== 'granted') {
    console.warn('Notification permission not granted');
    return;
  }
  await showBrowserNotification(options);
}

/**
 * Send a push notification via service worker (with constructor fallback)
 */
export async function sendPushNotification(options: NotificationOptions): Promise<void> {
  const permission = await requestNotificationPermission();
  if (permission !== 'granted') {
    console.warn('Notification permission not granted');
    return;
  }
  await showBrowserNotification(options);
}

/**
 * Format currency for notification
 */
export function formatCurrencyForNotification(
  amount: number,
  currency: string = 'TRY'
): string {
  const formatter = new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return formatter.format(amount);
}

/**
 * Send valuation result notification
 */
export async function sendValuationNotification(
  totalGain: number,
  totalGainPercent: number,
  totalValue: number,
  currency: string = 'TRY',
  gainChange?: number,
  gainPercentChange?: number,
  valueChange?: number
): Promise<void> {
  if (!canSendNotifications()) {
    // Do not prompt from background valuation — only show if already granted
    console.warn('Notification permission not granted, cannot send notification');
    return;
  }

  const isProfit = totalGain >= 0;
  const emoji = isProfit ? '📈' : '📉';
  const sign = isProfit ? '+' : '';

  const title = `${emoji} Varlık Değerlemesi Tamamlandı`;

  let body =
    `Toplam Değer: ${formatCurrencyForNotification(totalValue, currency)}\n` +
    `Kar/Zarar: ${sign}${formatCurrencyForNotification(totalGain, currency)} (${sign}${totalGainPercent.toFixed(2)}%)`;

  if (gainChange !== undefined && gainPercentChange !== undefined && valueChange !== undefined) {
    const gainChangeSign = gainChange >= 0 ? '+' : '';
    const valueChangeSign = valueChange >= 0 ? '+' : '';
    const gainPercentChangeSign = gainPercentChange >= 0 ? '+' : '';

    body +=
      `\n\nDeğişim:\n` +
      `Değer: ${valueChangeSign}${formatCurrencyForNotification(valueChange, currency)}\n` +
      `Kar/Zarar: ${gainChangeSign}${formatCurrencyForNotification(gainChange, currency)} (${gainPercentChangeSign}${gainPercentChange.toFixed(2)}%)`;
  }

  console.log('📢 Preparing to send notification:', { title, body });

  try {
    await showBrowserNotification({
      title,
      body,
      tag: 'valuation',
      requireInteraction: false,
      vibrate: isProfit ? [200, 100, 200] : [300, 100, 300, 100, 300],
      data: {
        type: 'valuation',
        totalGain,
        totalGainPercent,
        totalValue,
        currency,
        gainChange,
        gainPercentChange,
        valueChange,
        url: '/portfolio',
      },
    });
    console.log('✅ Notification sent successfully');
  } catch (error) {
    console.error('❌ Error sending notification:', error);
    throw error;
  }
}
