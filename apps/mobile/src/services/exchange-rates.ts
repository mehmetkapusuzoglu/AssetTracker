import {apiClient} from './client';
import type {ExchangeRateResponse} from '@/types';

export type {ExchangeRateResponse};

export async function getExchangeRate(
  from: string,
  to: string,
): Promise<number | null> {
  try {
    const data = await apiClient.get<ExchangeRateResponse>(
      `/api/v1/exchange-rates?from=${from}&to=${to}`,
    );
    return data.rate;
  } catch (error) {
    console.error(`Error fetching exchange rate ${from}->${to}:`, error);
    return null;
  }
}

export async function getAllExchangeRates(
  baseCurrency: string = 'TRY',
): Promise<Map<string, number>> {
  const rates = new Map<string, number>();
  try {
    const data = await apiClient.get<{rates?: Record<string, number>}>(
      `/api/v1/exchange-rates/all?base=${baseCurrency}`,
    );
    if (data.rates && typeof data.rates === 'object') {
      Object.entries(data.rates).forEach(([key, value]) => {
        rates.set(key, value as number);
      });
    }
  } catch (error) {
    console.error('Error fetching exchange rates:', error);
  }
  return rates;
}
