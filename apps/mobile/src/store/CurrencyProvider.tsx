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
import type {DisplayCurrency} from '@/types';

export const DISPLAY_CURRENCIES: DisplayCurrency[] = ['TRY', 'USD', 'EUR'];

type CurrencyContextType = {
  currency: DisplayCurrency;
  setCurrency: (currency: DisplayCurrency) => void;
};

const CurrencyContext = createContext<CurrencyContextType | undefined>(
  undefined,
);

function isValidCurrency(value: string | null): value is DisplayCurrency {
  return value === 'TRY' || value === 'USD' || value === 'EUR';
}

export function CurrencyProvider({children}: {children: React.ReactNode}) {
  const [currency, setCurrencyState] = useState<DisplayCurrency>('TRY');
  const touchedRef = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEYS.currency).then(saved => {
      if (touchedRef.current) return;
      if (isValidCurrency(saved)) setCurrencyState(saved);
    });
  }, []);

  const setCurrency = useCallback((next: DisplayCurrency) => {
    touchedRef.current = true;
    setCurrencyState(next);
    AsyncStorage.setItem(STORAGE_KEYS.currency, next);
  }, []);

  const value = useMemo(
    () => ({currency, setCurrency}),
    [currency, setCurrency],
  );

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error('useCurrency must be used within CurrencyProvider');
  return ctx;
}
