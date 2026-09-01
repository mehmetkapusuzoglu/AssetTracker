import React from 'react';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {ThemeProvider} from './ThemeProvider';
import {I18nProvider} from './I18nProvider';
import {AlertProvider} from './AlertProvider';
import {ToastProvider} from './ToastProvider';
import {CurrencyProvider} from './CurrencyProvider';
import {AuthProvider} from './AuthProvider';
import {PortfolioProvider} from './PortfolioProvider';
import {WidgetSync} from '@/components/WidgetSync';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

export function AppProviders({children}: {children: React.ReactNode}) {
  return (
    <ThemeProvider>
      <I18nProvider>
        <AlertProvider>
          <ToastProvider>
            <CurrencyProvider>
              <AuthProvider>
                <QueryClientProvider client={queryClient}>
                  <PortfolioProvider>
                    <WidgetSync />
                    {children}
                  </PortfolioProvider>
                </QueryClientProvider>
              </AuthProvider>
            </CurrencyProvider>
          </ToastProvider>
        </AlertProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
