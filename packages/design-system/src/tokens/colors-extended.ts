/**
 * Extended color palette for premium finance application
 * Includes semantic colors and emotional intelligence colors
 */

import { colors } from './colors';

/**
 * Primary palette - Deep Ocean Blues
 * Conveys trust, stability, professionalism
 */
export const oceanColors = {
  50: '#E6F2FF',
  100: '#CCE5FF',
  200: '#99CCFF',
  300: '#66B2FF',
  400: '#3399FF',
  500: '#0080FF', // Primary brand color
  600: '#0066CC', // Hover states
  700: '#004C99', // Active states
  800: '#003366', // Text on light
  900: '#001933', // Darkest
};

/**
 * Accent palette - Warm Gold
 * Represents value and success, positive without being aggressive
 */
export const goldColors = {
  50: '#FFF9E6',
  100: '#FFF3CC',
  200: '#FFE799',
  300: '#FFDB66',
  400: '#FFCF33',
  500: '#FFC300', // Primary accent
  600: '#CC9C00',
  700: '#997500',
  800: '#664E00',
  900: '#332700',
};

/**
 * Semantic colors with emotional intelligence
 * Calm, non-anxiety-inducing colors for gains/losses
 */
export const semanticColors = {
  // Success - Gains (calm green, not bright)
  success: {
    50: '#F0FDF4',
    100: '#DCFCE7',
    500: '#22C55E', // Gains - calm green
    600: '#16A34A',
    700: '#15803D',
  },

  // Loss - Subtle, not alarming
  loss: {
    50: '#FEF2F2',
    100: '#FEE2E2',
    500: '#EF4444', // Losses - muted red
    600: '#DC2626',
    700: '#B91C1C',
  },

  // Warning - Gentle amber
  warning: {
    50: '#FFFBEB',
    100: '#FEF3C7',
    500: '#F59E0B',
    600: '#D97706',
  },

  // Info - Soft blue
  info: {
    50: '#EFF6FF',
    100: '#DBEAFE',
    500: '#3B82F6',
    600: '#2563EB',
  },
};

/**
 * Dark mode colors - True dark with OLED optimization
 */
export const darkModeColors = {
  background: {
    primary: '#0A0A0A', // True black (OLED)
    secondary: '#141414', // Cards
    tertiary: '#1F1F1F', // Elevated elements
  },
  text: {
    primary: '#FAFAFA', // Primary text
    secondary: '#D4D4D4', // Secondary text
    tertiary: '#A3A3A3', // Tertiary text
  },
  borders: {
    default: '#2A2A2A',
    subtle: '#1F1F1F',
  },
};

/**
 * Get color for value change (gain/loss/neutral)
 */
export function getValueChangeColor(
  change: number,
  theme: 'light' | 'dark' = 'light'
): string {
  if (change > 0) {
    return semanticColors.success[500]; // Calm green for gains
  } else if (change < 0) {
    return semanticColors.loss[500]; // Muted red for losses
  } else {
    return theme === 'light' ? colors.neutral[400] : darkModeColors.text.tertiary;
  }
}

/**
 * Get background color for value change
 */
export function getValueChangeBackground(
  change: number,
  theme: 'light' | 'dark' = 'light'
): string {
  if (change > 0) {
    return semanticColors.success[50];
  } else if (change < 0) {
    return semanticColors.loss[50];
  } else {
    return theme === 'light' ? colors.neutral[50] : darkModeColors.background.secondary;
  }
}
