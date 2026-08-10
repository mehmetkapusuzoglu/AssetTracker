/**
 * Card chrome aligned with web dashboard (rounded-xl/2xl, slate borders, soft surfaces).
 */
import type {ThemeMode} from '@/types';
import {cssVars, navy, neutrals, ocean} from './colors';

export type CardVariant = 'default' | 'elevated' | 'hero' | 'glass';

export type CardTokens = {
  background: string;
  border: string;
  borderRadius: number;
  padding: number;
  shadowColor: string;
  shadowOpacity: number;
  shadowRadius: number;
  shadowOffsetY: number;
  elevation: number;
};

export type CardTheme = Record<CardVariant, CardTokens>;

export const lightCards: CardTheme = {
  default: {
    background: '#ffffff',
    border: 'rgba(226, 232, 240, 1)', // slate-200
    borderRadius: 16,
    padding: 16,
    shadowColor: '#0f172a',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffsetY: 2,
    elevation: 1,
  },
  elevated: {
    background: '#ffffff',
    border: 'rgba(203, 213, 225, 0.9)', // slate-300
    borderRadius: 16,
    padding: 16,
    shadowColor: '#0f172a',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffsetY: 6,
    elevation: 3,
  },
  hero: {
    background: '#ffffff',
    border: 'rgba(186, 230, 253, 0.9)', // sky-200
    borderRadius: 20,
    padding: 18,
    shadowColor: cssVars.ocean700,
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffsetY: 8,
    elevation: 4,
  },
  glass: {
    background: 'rgba(255, 255, 255, 0.86)',
    border: 'rgba(186, 230, 253, 0.55)',
    borderRadius: 16,
    padding: 16,
    shadowColor: ocean[700],
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffsetY: 4,
    elevation: 2,
  },
};

export const darkCards: CardTheme = {
  default: {
    background: '#121A2B',
    border: 'rgba(71, 85, 105, 0.95)', // slate-600
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000000',
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffsetY: 4,
    elevation: 3,
  },
  elevated: {
    background: '#1A2438',
    border: 'rgba(100, 116, 139, 0.9)', // slate-500
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000000',
    shadowOpacity: 0.5,
    shadowRadius: 14,
    shadowOffsetY: 6,
    elevation: 5,
  },
  hero: {
    background: '#152033',
    border: 'rgba(14, 165, 233, 0.4)',
    borderRadius: 20,
    padding: 18,
    shadowColor: cssVars.ocean500,
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffsetY: 8,
    elevation: 5,
  },
  glass: {
    background: 'rgba(18, 26, 43, 0.92)',
    border: 'rgba(14, 165, 233, 0.32)',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000000',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffsetY: 4,
    elevation: 3,
  },
};

export const navyCards: CardTheme = {
  default: {
    background: navy[800],
    border: navy[500],
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000000',
    shadowOpacity: 0.32,
    shadowRadius: 10,
    shadowOffsetY: 4,
    elevation: 3,
  },
  elevated: {
    background: navy[700],
    border: navy[400],
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000000',
    shadowOpacity: 0.4,
    shadowRadius: 14,
    shadowOffsetY: 6,
    elevation: 5,
  },
  hero: {
    background: navy[700],
    border: 'rgba(14, 165, 233, 0.4)',
    borderRadius: 20,
    padding: 18,
    shadowColor: cssVars.ocean500,
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffsetY: 8,
    elevation: 5,
  },
  glass: {
    background: 'rgba(30, 53, 82, 0.92)',
    border: 'rgba(14, 165, 233, 0.32)',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000000',
    shadowOpacity: 0.32,
    shadowRadius: 12,
    shadowOffsetY: 4,
    elevation: 3,
  },
};

export function getCardTheme(mode: ThemeMode): CardTheme {
  if (mode === 'dark') return darkCards;
  if (mode === 'navy') return navyCards;
  return lightCards;
}

/** Convenience: screen canvas + tab bar matching body backgrounds */
export const canvas = {
  light: {
    background: '#F5F9FC',
    tabBar: '#ffffff',
    /** Soft ocean wash: tinted top → paper */
    gradient: ['#E6F2FF', '#F5F9FC', '#FFFFFF'] as const,
  },
  dark: {
    background: '#01040F',
    tabBar: '#0B1220',
    gradient: ['#0B1220', '#01040F', '#000208'] as const,
  },
  navy: {
    background: navy[950],
    tabBar: '#040B14',
    gradient: [navy[900], navy[950], '#030910'] as const,
  },
} as const;

export type CanvasGradient = readonly [string, string, string];

export function getCanvasGradient(mode: ThemeMode): CanvasGradient {
  if (mode === 'dark') return canvas.dark.gradient;
  if (mode === 'navy') return canvas.navy.gradient;
  return canvas.light.gradient;
}
