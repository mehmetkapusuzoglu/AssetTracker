'use client';

import { useEffect, useState } from 'react';
import { useToast, Toast } from '../lib/toast';
import { useI18n } from '../lib/i18n';

export function ToastContainer() {
  const { subscribe, remove } = useToast();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const { t } = useI18n();

  useEffect(() => {
    const unsubscribe = subscribe(setToasts);
  
    return () => {
      unsubscribe();
    };
  }, [subscribe]);

  if (toasts.length === 0) {
    return null;
  }

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2 max-w-md">
      {toasts.map(toast => (
        <div
          key={toast.id}
          className={`px-4 py-3 rounded-lg shadow-lg min-w-[300px] flex items-center justify-between gap-4 animate-in slide-in-from-right-5 ${
            toast.type === 'success' 
              ? 'bg-green-500 text-white dark:bg-green-600' 
              : toast.type === 'error' 
              ? 'bg-red-500 text-white dark:bg-red-600' 
              : toast.type === 'warning' 
              ? 'bg-yellow-500 text-white dark:bg-yellow-600' 
              : 'bg-blue-500 text-white dark:bg-blue-600'
          }`}
        >
          <span className="flex-1">{toast.message}</span>
          <button
            onClick={() => remove(toast.id)}
            className="text-white hover:text-gray-200 text-xl font-bold"
            aria-label={t('common.close') || 'Close'}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
