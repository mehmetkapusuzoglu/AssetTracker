import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {STORAGE_KEYS} from '@/config';
import {translations} from '@/i18n/translations';
import type {Language} from '@/types';

type I18nContextType = {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
};

const I18nContext = createContext<I18nContextType | undefined>(undefined);

export function I18nProvider({children}: {children: React.ReactNode}) {
  const [language, setLanguageState] = useState<Language>('tr');
  const touchedRef = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEYS.language).then(saved => {
      if (touchedRef.current) return;
      if (saved === 'en' || saved === 'tr') setLanguageState(saved);
    });
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    touchedRef.current = true;
    setLanguageState(lang);
    AsyncStorage.setItem(STORAGE_KEYS.language, lang);
  }, []);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => {
      const dict = translations[language] || translations.en;
      let text = dict[key] || translations.en[key] || key;
      if (vars) {
        Object.entries(vars).forEach(([k, v]) => {
          text = text.replace(new RegExp(`{{${k}}}`, 'g'), String(v));
        });
      }
      return text;
    },
    [language],
  );

  const value = useMemo(
    () => ({language, setLanguage, t}),
    [language, setLanguage, t],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}
