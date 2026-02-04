import { colors } from '../tokens/colors';

export const lightTheme = {
  colors: {
    background: colors.neutral[50],
    surface: '#ffffff',
    text: {
      primary: colors.neutral[900],
      secondary: colors.neutral[600],
      tertiary: colors.neutral[400],
    },
    border: colors.neutral[200],
    primary: colors.primary[600],
    accent: colors.accent[500],
    success: colors.success[500],
    error: colors.error[500],
    warning: colors.warning[500],
    info: colors.info[500],
  },
} as const;
