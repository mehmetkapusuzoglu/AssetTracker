import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {Appearance} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {STORAGE_KEYS} from '@/config';
import {getAppTheme, type AppTheme, type CardVariant} from '@/theme';
import type {ThemeMode, ThemePreference} from '@/types';

type ThemeContextType = {
  /** Resolved mode used for colors, StatusBar, navigation */
  theme: ThemeMode;
  /** Explicit user choice */
  preference: ThemePreference;
  colors: AppTheme['colors'];
  cards: AppTheme['cards'];
  getCard: (variant?: CardVariant) => AppTheme['cards'][CardVariant];
  toggleTheme: () => void;
  setTheme: (mode: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_PREFERENCES: ThemePreference[] = ['light', 'dark', 'navy'];

function isThemePreference(value: string | null): value is ThemePreference {
  return value !== null && (THEME_PREFERENCES as string[]).includes(value);
}

/** OS appearance → app theme (navy is app-only, never from system). */
function themeFromSystem(): ThemeMode {
  return Appearance.getColorScheme() === 'dark' ? 'dark' : 'light';
}

/**
 * Resolve stored preference.
 * - known values → kept
 * - legacy `system` → navy (previous migration)
 * - missing → null (first install; caller seeds from OS)
 */
function readStoredPreference(saved: string | null): ThemePreference | null {
  if (saved === 'system') return 'navy';
  if (isThemePreference(saved)) return saved;
  return null;
}

export function ThemeProvider({children}: {children: React.ReactNode}) {
  const [preference, setPreference] = useState<ThemePreference>(themeFromSystem);
  const [theme, setThemeState] = useState<ThemeMode>(themeFromSystem);
  const touchedRef = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEYS.theme).then(saved => {
      if (touchedRef.current) return;

      const stored = readStoredPreference(saved);
      if (stored) {
        setPreference(stored);
        setThemeState(stored);
        if (saved === 'system') {
          AsyncStorage.setItem(STORAGE_KEYS.theme, 'navy');
        }
        return;
      }

      // First install: lock in the current OS light/dark mode.
      const initial = themeFromSystem();
      setPreference(initial);
      setThemeState(initial);
      AsyncStorage.setItem(STORAGE_KEYS.theme, initial);
    });
  }, []);

  const setTheme = useCallback((mode: ThemePreference) => {
    touchedRef.current = true;
    setPreference(mode);
    setThemeState(mode);
    AsyncStorage.setItem(STORAGE_KEYS.theme, mode);
  }, []);

  const toggleTheme = useCallback(() => {
    touchedRef.current = true;
    setThemeState(prev => {
      const next: ThemeMode = prev === 'light' ? 'dark' : 'light';
      setPreference(next);
      AsyncStorage.setItem(STORAGE_KEYS.theme, next);
      return next;
    });
  }, []);

  const appTheme = useMemo(() => getAppTheme(theme), [theme]);

  const getCard = useCallback(
    (variant: CardVariant = 'default') => appTheme.cards[variant],
    [appTheme],
  );

  const value = useMemo(
    () => ({
      theme,
      preference,
      colors: appTheme.colors,
      cards: appTheme.cards,
      getCard,
      toggleTheme,
      setTheme,
    }),
    [theme, preference, appTheme, getCard, toggleTheme, setTheme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
