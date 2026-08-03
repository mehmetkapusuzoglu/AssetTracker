'use client';

import { createContext, useContext, useEffect, useState } from 'react';

type Currency = 'TRY' | 'USD' | 'EUR';

interface CurrencyContextType {
  currency: Currency;
  setCurrency: (currency: Currency) => void;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

function isValidCurrency(value: string | null): value is Currency {
  return value === 'TRY' || value === 'USD' || value === 'EUR';
}

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  // Always start with TRY so server HTML and the first client render match (avoids hydration errors).
  const [currency, setCurrencyState] = useState<Currency>('TRY');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('currency');
    if (isValidCurrency(saved)) {
      setCurrencyState(saved);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    // Don't persist the SSR default before we've read localStorage
    if (!hydrated) return;
    localStorage.setItem('currency', currency);
  }, [currency, hydrated]);

  const setCurrency = (newCurrency: Currency) => {
    setCurrencyState(newCurrency);
  };

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within CurrencyProvider');
  }
  return context;
}
