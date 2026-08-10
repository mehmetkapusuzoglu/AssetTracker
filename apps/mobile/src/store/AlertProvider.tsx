import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AppAlert,
  type AppAlertButton,
  type AppAlertTone,
} from '@/components/AppAlert';
import {useI18n} from '@/store/I18nProvider';

export type ShowAlertOptions = {
  title: string;
  message?: string;
  buttons?: AppAlertButton[];
  tone?: AppAlertTone;
};

type AlertContextType = {
  showAlert: (options: ShowAlertOptions) => Promise<string | undefined>;
};

const AlertContext = createContext<AlertContextType | undefined>(undefined);

type ActiveAlert = {
  title: string;
  message?: string;
  buttons: AppAlertButton[];
  tone?: AppAlertTone;
};

export function AlertProvider({children}: {children: React.ReactNode}) {
  const {t} = useI18n();
  const [active, setActive] = useState<ActiveAlert | null>(null);
  const resolveRef = useRef<((pressed?: string) => void) | null>(null);

  const close = useCallback((pressed?: string) => {
    const resolve = resolveRef.current;
    resolveRef.current = null;
    setActive(null);
    resolve?.(pressed);
  }, []);

  const showAlert = useCallback(
    (options: ShowAlertOptions) =>
      new Promise<string | undefined>(resolve => {
        // Replace any open alert so only one dialog is active
        if (resolveRef.current) {
          resolveRef.current(undefined);
          resolveRef.current = null;
        }

        resolveRef.current = resolve;

        const defaultButtons: AppAlertButton[] = [
          {text: t('common.ok'), style: 'default'},
        ];
        const rawButtons =
          options.buttons && options.buttons.length > 0
            ? options.buttons
            : defaultButtons;

        const buttons = rawButtons.map(btn => ({
          ...btn,
          onPress: () => {
            const original = btn.onPress;
            close(btn.text);
            original?.();
          },
        }));

        setActive({
          title: options.title,
          message: options.message,
          tone: options.tone,
          buttons,
        });
      }),
    [close, t],
  );

  const value = useMemo(() => ({showAlert}), [showAlert]);

  return (
    <AlertContext.Provider value={value}>
      {children}
      <AppAlert
        visible={!!active}
        title={active?.title ?? ''}
        message={active?.message}
        buttons={active?.buttons ?? []}
        tone={active?.tone}
        onRequestClose={() => close(undefined)}
      />
    </AlertContext.Provider>
  );
}

export function useAlert() {
  const ctx = useContext(AlertContext);
  if (!ctx) throw new Error('useAlert must be used within AlertProvider');
  return ctx;
}
