'use client';

import { useState, useEffect } from 'react';
import { requestNotificationPermission, canSendNotifications } from '../lib/notifications';
import { useI18n } from '../lib/i18n';

export function NotificationPermission() {
  const { t } = useI18n();
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [showBanner, setShowBanner] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setPermission(Notification.permission);
      // Show banner if permission is not granted and not denied (user hasn't been asked yet)
      if (Notification.permission === 'default') {
        setShowBanner(true);
      }
    }
  }, []);

  const handleRequestPermission = async () => {
    const newPermission = await requestNotificationPermission();
    setPermission(newPermission);
    if (newPermission === 'granted') {
      setShowBanner(false);
    }
  };

  // Don't render anything on server or if not mounted
  if (!isMounted || typeof window === 'undefined' || !('Notification' in window)) {
    return null;
  }

  if (permission === 'granted') {
    return null; // Permission already granted
  }

  if (permission === 'denied') {
    return null; // Permission denied, don't show banner
  }

  if (!showBanner) {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 bg-blue-600 text-white p-4 rounded-lg shadow-lg z-50 max-w-sm">
      <div className="flex items-start gap-3">
        <div className="text-2xl">🔔</div>
        <div className="flex-1">
          <h3 className="font-semibold mb-1">Bildirim İzni</h3>
          <p className="text-sm mb-3">
            Varlık değerlemesi sonuçlarını bildirim olarak almak için izin verin.
          </p>
          <div className="flex gap-2">
            <button
              onClick={handleRequestPermission}
              className="bg-white text-blue-600 px-4 py-2 rounded font-medium text-sm hover:bg-blue-50 transition-colors"
            >
              İzin Ver
            </button>
            <button
              onClick={() => setShowBanner(false)}
              className="bg-blue-700 text-white px-4 py-2 rounded font-medium text-sm hover:bg-blue-800 transition-colors"
            >
              Daha Sonra
            </button>
          </div>
        </div>
        <button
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
