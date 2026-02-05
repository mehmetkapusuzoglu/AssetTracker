/**
 * Push Notification Utility
 * Handles browser notifications and permission requests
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

/**
 * Request notification permission from the user
 */
export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!('Notification' in window)) {
    console.warn('This browser does not support notifications');
    return 'denied';
  }

  if (Notification.permission === 'granted') {
    return 'granted';
  }

  if (Notification.permission !== 'denied') {
    const permission = await Notification.requestPermission();
    return permission;
  }

  return 'denied';
}

/**
 * Check if notifications are supported and permitted
 */
export function canSendNotifications(): boolean {
  return (
    'Notification' in window &&
    Notification.permission === 'granted'
  );
}

/**
 * Register service worker for push notifications
 */
export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) {
    console.warn('Service workers are not supported');
    return null;
  }

  try {
    const registration = await navigator.serviceWorker.register('/service-worker.js', {
      scope: '/',
    });
    console.log('Service Worker registered:', registration);
    return registration;
  } catch (error) {
    console.error('Service Worker registration failed:', error);
    return null;
  }
}

/**
 * Send a browser notification
 */
export async function sendNotification(options: NotificationOptions): Promise<void> {
  // Request permission if not already granted
  const permission = await requestNotificationPermission();
  
  if (permission !== 'granted') {
    console.warn('Notification permission not granted');
    return;
  }

  // Register service worker if not already registered
  await registerServiceWorker();

  // Send notification
  if ('Notification' in window && Notification.permission === 'granted') {
    const notificationOptions: NotificationOptions = {
      icon: '/favicon.svg',
      badge: '/favicon.svg',
      tag: 'default',
      requireInteraction: false,
      ...options,
    };

    const browserNotificationOptions: Omit<NotificationOptions, 'title'> = {
      body: options.body,
      icon: notificationOptions.icon,
      badge: notificationOptions.badge,
      tag: notificationOptions.tag,
      requireInteraction: notificationOptions.requireInteraction,
      data: notificationOptions.data,
      ...(notificationOptions.silent !== undefined && { silent: notificationOptions.silent }),
    };

    new Notification(options.title, browserNotificationOptions);
  }
}

/**
 * Send a push notification via service worker
 */
export async function sendPushNotification(options: NotificationOptions): Promise<void> {
  // Request permission if not already granted
  const permission = await requestNotificationPermission();
  
  if (permission !== 'granted') {
    console.warn('Notification permission not granted');
    return;
  }

  // Register service worker
  const registration = await registerServiceWorker();
  
  if (!registration) {
    // Fallback to regular notification
    await sendNotification(options);
    return;
  }

  // Send push notification via service worker
  const notificationOptions: {
    body: string;
    icon?: string;
    badge?: string;
    tag?: string;
    requireInteraction?: boolean;
    data?: any;
    silent?: boolean;
    vibrate?: number[];
  } = {
    body: options.body,
    icon: options.icon || '/icon-192x192.png',
    badge: options.badge || '/icon-192x192.png',
    tag: options.tag || 'default',
    requireInteraction: options.requireInteraction || false,
    data: options.data || {},
    ...(options.silent !== undefined && { silent: options.silent }),
    ...(options.vibrate && { vibrate: options.vibrate }),
  };

  await registration.showNotification(options.title, notificationOptions);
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
  // Check permission first
  const permission = await requestNotificationPermission();
  if (permission !== 'granted') {
    console.warn('Notification permission not granted, cannot send notification');
    return;
  }

  const isProfit = totalGain >= 0;
  const emoji = isProfit ? '📈' : '📉';
  const sign = isProfit ? '+' : '';
  
  const title = `${emoji} Varlık Değerlemesi Tamamlandı`;
  
  // Build notification body with change information if available
  let body = `Toplam Değer: ${formatCurrencyForNotification(totalValue, currency)}\n` +
    `Kar/Zarar: ${sign}${formatCurrencyForNotification(totalGain, currency)} (${sign}${totalGainPercent.toFixed(2)}%)`;
  
  // Add change information if available
  if (gainChange !== undefined && gainPercentChange !== undefined && valueChange !== undefined) {
    const gainChangeSign = gainChange >= 0 ? '+' : '';
    const valueChangeSign = valueChange >= 0 ? '+' : '';
    const gainPercentChangeSign = gainPercentChange >= 0 ? '+' : '';
    
    body += `\n\nDeğişim:\n` +
      `Değer: ${valueChangeSign}${formatCurrencyForNotification(valueChange, currency)}\n` +
      `Kar/Zarar: ${gainChangeSign}${formatCurrencyForNotification(gainChange, currency)} (${gainPercentChangeSign}${gainPercentChange.toFixed(2)}%)`;
  }

  console.log('📢 Preparing to send notification:', { title, body });

  try {
    await sendPushNotification({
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
      },
    });
    console.log('✅ Notification sent successfully');
  } catch (error) {
    console.error('❌ Error sending notification:', error);
    throw error;
  }
}
