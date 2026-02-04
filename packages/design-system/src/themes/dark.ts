import { colors } from '../tokens/colors';

export const darkTheme = {
  colors: {
    background: colors.neutral[950], // OLED-optimized true black
    surface: colors.neutral[900],
    text: {
      primary: colors.neutral[50],
      secondary: colors.neutral[400],
      tertiary: colors.neutral[600],
    },
    border: colors.neutral[800],
    primary: colors.primary[400],
    accent: colors.accent[400],
    success: colors.success[500],
    error: colors.error[500],
    warning: colors.warning[500],
    info: colors.info[500],
  },
} as const;
