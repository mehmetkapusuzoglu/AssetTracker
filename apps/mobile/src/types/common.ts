/** Ported from apps/web/lib/currency.tsx, theme.tsx, i18n.tsx, toast.tsx */

export type DisplayCurrency = 'TRY' | 'USD' | 'EUR';
/** Resolved appearance used for colors / StatusBar */
export type ThemeMode = 'light' | 'dark' | 'navy';
/** Saved user choice. On first install, seeded from the OS light/dark setting. */
export type ThemePreference = ThemeMode;
export type Language = 'en' | 'tr';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
  duration?: number;
}
