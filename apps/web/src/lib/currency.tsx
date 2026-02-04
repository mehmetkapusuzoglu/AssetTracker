'use client';

import { createContext, useContext, useEffect, useState } from 'react';

type Currency = 'TRY' | 'USD' | 'EUR';

interface CurrencyContextType {
  currency: Currency;
  setCurrency: (currency: Currency) => void;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  // Initialize currency from localStorage or default to TRY
  const getInitialCurrency = (): Currency => {
    if (typeof window === 'undefined') {
      return 'TRY'; // SSR fallback
    }
    
    // Check localStorage first
    const savedCurrency = localStorage.getItem('currency') as Currency;
    if (savedCurrency === 'TRY' || savedCurrency === 'USD' || savedCurrency === 'EUR') {
      return savedCurrency;
    }
    
    // Default to TRY
    return 'TRY';
  };

  const [currency, setCurrencyState] = useState<Currency>(getInitialCurrency);

  useEffect(() => {
    // Save to localStorage when currency changes
    if (typeof window !== 'undefined') {
      localStorage.setItem('currency', currency);
    }
  }, [currency]);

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
