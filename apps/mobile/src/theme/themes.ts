import type {ThemeMode} from '@/types';
import {
  cssVars,
  getValueChangeBackground,
  getValueChangeColor,
  gold,
  navy,
  neutrals,
  ocean,
  semantic,
} from './colors';
import {canvas, getCardTheme, type CardTheme} from './cards';

export type AppThemeColors = {
  background: string;
  surface: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  border: string;
  primary: string;
  primarySoft: string;
  accent: string;
  /** Soft gold wash — pair with `accent` for critical CTA chrome only. */
  accentSoft: string;
  success: string;
  error: string;
  warning: string;
  info: string;
  gain: string;
  loss: string;
  gainSoft: string;
  lossSoft: string;
  card: string;
  cardBorder: string;
  cardElevated: string;
  heroBorder: string;
  tabBar: string;
  /** Brand ladders (web Tailwind parity) */
  ocean: typeof ocean;
  gold: typeof gold;
  navy: typeof navy;
  /** Web CSS variable aliases */
  cssVars: typeof cssVars;
};

export type AppTheme = {
  mode: ThemeMode;
  colors: AppThemeColors;
  cards: CardTheme;
};

export const lightAppTheme: AppTheme = {
  mode: 'light',
  colors: {
    background: canvas.light.background,
    surface: '#ffffff',
    textPrimary: neutrals[900],
    textSecondary: neutrals[600],
    textTertiary: neutrals[400],
    border: '#e2e8f0',
    primary: cssVars.ocean500,
    primarySoft: ocean[50],
    accent: cssVars.gold500,
    accentSoft: gold[50],
    success: semantic.success[500],
    error: semantic.loss[500],
    warning: semantic.warning[500],
    info: semantic.info[500],
    gain: semantic.success[500],
    loss: semantic.loss[500],
    gainSoft: semantic.success[50],
    lossSoft: semantic.loss[50],
    card: '#ffffff',
    cardBorder: '#e2e8f0',
    cardElevated: '#ffffff',
    heroBorder: '#bae6fd',
    tabBar: canvas.light.tabBar,
    ocean,
    gold,
    navy,
    cssVars,
  },
  cards: getCardTheme('light'),
};

export const darkAppTheme: AppTheme = {
  mode: 'dark',
  colors: {
    background: canvas.dark.background,
    surface: '#121A2B',
    textPrimary: neutrals[50],
    textSecondary: neutrals[300],
    textTertiary: neutrals[400],
    border: '#334155',
    primary: ocean[400],
    primarySoft: 'rgba(51, 153, 255, 0.22)',
    accent: gold[400],
    accentSoft: 'rgba(255, 195, 0, 0.14)',
    success: semantic.success[500],
    error: semantic.loss[500],
    warning: semantic.warning[500],
    info: semantic.info[500],
    gain: semantic.success[500],
    loss: semantic.loss[500],
    gainSoft: 'rgba(34,197,94,0.14)',
    lossSoft: 'rgba(239,68,68,0.14)',
    card: '#121A2B',
    cardBorder: '#475569',
    cardElevated: '#1A2438',
    heroBorder: 'rgba(14, 165, 233, 0.4)',
    tabBar: canvas.dark.tabBar,
    ocean,
    gold,
    navy,
    cssVars,
  },
  cards: getCardTheme('dark'),
};

export const navyAppTheme: AppTheme = {
  mode: 'navy',
  colors: {
    background: canvas.navy.background,
    surface: navy[800],
    textPrimary: navy[50],
    textSecondary: navy[100],
    textTertiary: navy[200],
    border: navy[500],
    primary: ocean[400],
    primarySoft: 'rgba(51, 153, 255, 0.22)',
    accent: gold[400],
    accentSoft: 'rgba(255, 195, 0, 0.14)',
    success: semantic.success[500],
    error: semantic.loss[500],
    warning: semantic.warning[500],
    info: semantic.info[500],
    gain: semantic.success[500],
    loss: semantic.loss[500],
    gainSoft: 'rgba(34,197,94,0.14)',
    lossSoft: 'rgba(239,68,68,0.14)',
    card: navy[800],
    cardBorder: navy[500],
    cardElevated: navy[700],
    heroBorder: 'rgba(14, 165, 233, 0.4)',
    tabBar: canvas.navy.tabBar,
    ocean,
    gold,
    navy,
    cssVars,
  },
  cards: getCardTheme('navy'),
};

export function getAppTheme(mode: ThemeMode): AppTheme {
  if (mode === 'dark') return darkAppTheme;
  if (mode === 'navy') return navyAppTheme;
  return lightAppTheme;
}

/** StatusBar / nav chrome: navy uses light content like dark */
export function isDimThemeMode(mode: ThemeMode): boolean {
  return mode === 'dark' || mode === 'navy';
}

/** Readable chip colors for light + dim themes (filters, history, forms). */
export function getChipColors(
  colors: AppThemeColors,
  active: boolean,
): {backgroundColor: string; borderColor: string; color: string} {
  if (active) {
    return {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
      color: '#ffffff',
    };
  }
  return {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    color: colors.textSecondary,
  };
}

export {getValueChangeColor, getValueChangeBackground};
