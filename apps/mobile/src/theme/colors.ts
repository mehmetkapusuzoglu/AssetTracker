/**
 * Brand palette aligned with web Tailwind (`ocean`/`gold`) + CSS vars in globals.css.
 * CSS parity: --ocean-500 #0ea5e9, --ocean-700 #0369a1, --gold-500 #f59e0b
 * Brand ladder (Tailwind / design-system extended): ocean 500 #0080FF, gold 500 #FFC300
 */

export const ocean = {
  50: '#E6F2FF',
  100: '#CCE5FF',
  200: '#99CCFF',
  300: '#66B2FF',
  400: '#3399FF',
  500: '#0080FF',
  600: '#0066CC',
  700: '#004C99',
  800: '#003366',
  900: '#001933',
} as const;

export const gold = {
  50: '#FFF9E6',
  100: '#FFF3CC',
  200: '#FFE799',
  300: '#FFDB66',
  400: '#FFCF33',
  500: '#FFC300',
  600: '#CC9C00',
  700: '#997500',
  800: '#664E00',
  900: '#332700',
} as const;

/** Matches apps/web/app/globals.css :root variables */
export const cssVars = {
  ocean500: '#0ea5e9',
  ocean700: '#0369a1',
  gold500: '#f59e0b',
  foregroundLight: 'rgb(15, 23, 42)',
  foregroundDark: 'rgb(248, 250, 252)',
  backgroundStartLight: 'rgb(248, 250, 252)',
  backgroundEndLight: 'rgb(255, 255, 255)',
  backgroundStartDark: 'rgb(2, 6, 23)',
  backgroundEndDark: 'rgb(15, 23, 42)',
} as const;

export const neutrals = {
  50: '#fafafa',
  100: '#f5f5f5',
  200: '#e5e5e5',
  300: '#d4d4d4',
  400: '#a3a3a3',
  500: '#737373',
  600: '#525252',
  700: '#404040',
  800: '#262626',
  900: '#171717',
  950: '#0a0a0a',
} as const;

/** Fixed lacivert / navy theme (Settings third option; not OS-following) */
export const navy = {
  50: '#E8EEF5',
  100: '#C5D0E0',
  200: '#8FA3BF',
  300: '#5C7A9E',
  400: '#3D5A80',
  500: '#2B4566',
  600: '#1E3552',
  700: '#152A45',
  800: '#12253D',
  900: '#0A1628',
  950: '#061018',
} as const;

export const semantic = {
  success: {
    50: '#F0FDF4',
    100: '#DCFCE7',
    500: '#22C55E',
    600: '#16A34A',
    700: '#15803D',
  },
  loss: {
    50: '#FEF2F2',
    100: '#FEE2E2',
    500: '#EF4444',
    600: '#DC2626',
    700: '#B91C1C',
  },
  warning: {
    50: '#FFFBEB',
    100: '#FEF3C7',
    500: '#F59E0B',
    600: '#D97706',
  },
  info: {
    50: '#EFF6FF',
    100: '#DBEAFE',
    500: '#3B82F6',
    600: '#2563EB',
  },
} as const;

function isDimTheme(mode: 'light' | 'dark' | 'navy'): boolean {
  return mode === 'dark' || mode === 'navy';
}

export function getValueChangeColor(
  change: number,
  mode: 'light' | 'dark' | 'navy' = 'light',
): string {
  if (change > 0) return semantic.success[500];
  if (change < 0) return semantic.loss[500];
  return isDimTheme(mode) ? neutrals[400] : neutrals[500];
}

export function getValueChangeBackground(
  change: number,
  mode: 'light' | 'dark' | 'navy' = 'light',
): string {
  if (change > 0) {
    return isDimTheme(mode) ? 'rgba(34,197,94,0.14)' : semantic.success[50];
  }
  if (change < 0) {
    return isDimTheme(mode) ? 'rgba(239,68,68,0.14)' : semantic.loss[50];
  }
  return isDimTheme(mode) ? neutrals[900] : neutrals[50];
}
