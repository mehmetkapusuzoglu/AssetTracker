/**
 * Exchange Rate API client
 */

// API URL configuration
// Strategy: Always use Next.js API routes (same origin) unless explicitly set
// This works in both development and production
const getApiBaseUrl = (): string => {
  // If explicitly set via env, use it
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL;
  }
  
  // Always prefer same-origin (Next.js API routes) in browser
  // This works in both development and production
  if (typeof window !== 'undefined') {
    return ''; // Empty string = same origin (relative URLs)
  }
  
  // Server-side: use same origin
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
