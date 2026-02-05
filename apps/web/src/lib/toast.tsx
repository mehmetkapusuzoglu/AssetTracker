'use client';

import { useState, useCallback, useEffect } from 'react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
  duration?: number;
}

let toastId = 0;
const listeners = new Set<(toasts: Toast[]) => void>();
let toasts: Toast[] = [];

export function useToast() {
  const [, setState] = useState(0);

  const show = useCallback((message: string, type: ToastType = 'info', duration = 3000) => {
    const id = `toast-${++toastId}`;
    const toast: Toast = { id, message, type, duration };
    
    toasts = [...toasts, toast];
    listeners.forEach(listener => listener([...toasts]));

    if (duration > 0) {
      setTimeout(() => {
        toasts = toasts.filter(t => t.id !== id);
        listeners.forEach(listener => listener([...toasts]));
      }, duration);
    }
  }, []);

  const remove = useCallback((id: string) => {
    toasts = toasts.filter(t => t.id !== id);
    listeners.forEach(listener => listener([...toasts]));
  }, []);

  const subscribe = useCallback((listener: (toasts: Toast[]) => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return { show, remove, subscribe, toasts };
}
