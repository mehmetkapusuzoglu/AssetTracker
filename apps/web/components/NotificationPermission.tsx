'use client';

import { useState, useEffect } from 'react';
import {
  requestNotificationPermission,
  registerServiceWorker,
  getNotificationSupportStatus,
  isNotificationApiAvailable,
  isSecureNotificationContext,
} from '@/lib/notifications';

export function NotificationPermission() {
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported' | 'insecure'>('default');
  const [showBanner, setShowBanner] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setIsMounted(true);
    if (typeof window === 'undefined') return;

    if (!isNotificationApiAvailable()) {
      setPermission('unsupported');
      return;
    }

    if (!isSecureNotificationContext()) {
      setPermission('insecure');
      // Still show banner so the user understands why it won't work on HTTP / odd contexts
      setShowBanner(true);
      return;
    }

    setPermission(Notification.permission);
    if (Notification.permission === 'default') {
      setShowBanner(true);
    }
  }, []);

  const handleRequestPermission = async () => {
    setErrorMessage(null);
    setBusy(true);
    try {
      const status = getNotificationSupportStatus();
      if (status === 'unsupported') {
        setErrorMessage('Bu tarayıcı bildirimleri desteklemiyor.');
        setPermission('unsupported');
        return;
      }
      if (status === 'insecure') {
        setErrorMessage('Bildirimler için güvenli bağlantı (HTTPS) gerekir.');
        setPermission('insecure');
        return;
      }

      // Request permission first while still in the user-gesture turn (important for Safari/Firefox)
      const newPermission = await requestNotificationPermission();
      setPermission(newPermission);

      if (newPermission === 'granted') {
        // Register SW after grant so later showNotification works cross-browser
        await registerServiceWorker();
        setShowBanner(false);
      } else if (newPermission === 'denied') {
        setErrorMessage(
          'Bildirim izni reddedildi. Tarayıcı site ayarlarından yeniden izin verebilirsiniz.'
        );
        setShowBanner(false);
      } else {
        setErrorMessage('İzin tamamlanamadı. Lütfen tekrar deneyin.');
      }
    } catch (error: any) {
      console.error('Permission request failed:', error);
      setErrorMessage(
        error?.message ||
          'Bildirim izni alınamadı. Tarayıcı ayarlarını kontrol edip tekrar deneyin.'
      );
    } finally {
      setBusy(false);
    }
  };

  if (!isMounted) {
    return null;
  }

  if (permission === 'granted' || permission === 'denied' || permission === 'unsupported') {
    return null;
  }

  if (!showBanner) {
    return null;
  }

  const isInsecure = permission === 'insecure';

  return (
    <div className="fixed bottom-4 right-4 bg-blue-600 text-white p-4 rounded-lg shadow-lg z-50 max-w-sm">
      <div className="flex items-start gap-3">
        <div className="text-2xl" aria-hidden>
          🔔
        </div>
        <div className="flex-1">
          <h3 className="font-semibold mb-1">Bildirim İzni</h3>
          <p className="text-sm mb-3">
            {isInsecure
              ? 'Bildirimler yalnızca güvenli bağlantıda (HTTPS) kullanılabilir.'
              : 'Varlık değerlemesi sonuçlarını bildirim olarak almak için izin verin.'}
          </p>
          {errorMessage ? (
            <p className="text-xs mb-3 text-blue-100 bg-blue-700/60 rounded px-2 py-1.5">{errorMessage}</p>
          ) : null}
          <div className="flex gap-2">
            {!isInsecure ? (
              <button
                type="button"
                onClick={handleRequestPermission}
                disabled={busy}
                className="bg-white text-blue-600 px-4 py-2 rounded font-medium text-sm hover:bg-blue-50 transition-colors disabled:opacity-60"
              >
                {busy ? 'İsteniyor…' : 'İzin Ver'}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setShowBanner(false)}
              className="bg-blue-700 text-white px-4 py-2 rounded font-medium text-sm hover:bg-blue-800 transition-colors"
            >
              Daha Sonra
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowBanner(false)}
          className="text-white/80 hover:text-white"
          aria-label="Close"
        >
          ×
        </button>
      </div>
    </div>
  );
}
