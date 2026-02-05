/**
 * Exchange Rate API client
 */

// API URL configuration - same logic as price-api.ts
const getApiBaseUrl = (): string => {
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL;
  }
  if (typeof window !== 'undefined') {
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      return 'http://localhost:3001';
    }
    return '';
  }
  if (process.env.NODE_ENV === 'development') {
    return 'http://localhost:3001';
  }
  return '';
};

const API_BASE_URL = getApiBaseUrl();

export interface ExchangeRateResponse {
  from: string;
  to: string;
  rate: number;
  timestamp: string;
}

export async function getExchangeRate(
  from: string,
  to: string
): Promise<number | null> {
  try {
    const url = API_BASE_URL 
      ? `${API_BASE_URL}/api/v1/exchange-rates?from=${from}&to=${to}`
      : `/api/v1/exchange-rates?from=${from}&to=${to}`;
    
    const response = await fetch(url);

    if (!response.ok) {
      console.error(`Failed to fetch exchange rate ${from}->${to}:`, response.statusText);
      return null;
    }

    const data: ExchangeRateResponse = await response.json();
    return data.rate;
  } catch (error) {
    console.error(`Error fetching exchange rate ${from}->${to}:`, error);
    return null;
  }
}

export async function getAllExchangeRates(
  baseCurrency: string = 'TRY'
): Promise<Map<string, number>> {
  const rates = new Map<string, number>();

  try {
    const url = API_BASE_URL 
      ? `${API_BASE_URL}/api/v1/exchange-rates/all?base=${baseCurrency}`
      : `/api/v1/exchange-rates/all?base=${baseCurrency}`;
    
    const response = await fetch(url);

    if (!response.ok) {
      console.error('Failed to fetch exchange rates:', response.statusText);
      return rates;
    }

    const data = await response.json();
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
