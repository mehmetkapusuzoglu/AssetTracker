import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import {AppToast} from '@/components/AppToast';
import type {Toast, ToastType} from '@/types';

type ToastContextType = {
  show: (message: string, type?: ToastType, duration?: number) => void;
  remove: (id: string) => void;
};

const ToastContext = createContext<ToastContextType | undefined>(undefined);

let toastSeq = 0;

export function ToastProvider({children}: {children: React.ReactNode}) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const remove = useCallback((id: string) => {
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const show = useCallback(
    (message: string, type: ToastType = 'info', duration = 3000) => {
      const id = `toast-${++toastSeq}`;
      const toast: Toast = {id, message, type, duration};
      setToasts(prev => [...prev, toast]);

      if (duration > 0) {
        const timer = setTimeout(() => remove(id), duration);
        timers.current.set(id, timer);
      }
    },
    [remove],
  );

  const value = useMemo(() => ({show, remove}), [show, remove]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <AppToast toasts={toasts} onDismiss={remove} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
