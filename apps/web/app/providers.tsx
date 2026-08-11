'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { ThemeProvider } from '@/lib/theme';
import { I18nProvider } from '@/lib/i18n';
import { CurrencyProvider } from '@/lib/currency';
import { AuthProvider } from '@/lib/auth';
import { AppOpenTracker } from '@/components/AppOpenTracker';

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000, // 1 minute
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <ThemeProvider>
      <I18nProvider>
        <CurrencyProvider>
          <AuthProvider>
            <AppOpenTracker />
            <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
          </AuthProvider>
        </CurrencyProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
