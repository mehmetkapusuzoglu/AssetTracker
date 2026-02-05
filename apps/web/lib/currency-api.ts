// API URL configuration
// Strategy: Try Next.js API routes first (same origin), fallback to localhost:3001 only if explicitly set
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

export interface CurrencyType {
  kod: string;
  widgetAciklama: string;
  aciklama: string;
  mobilAciklama: string;
  satis: string; // Price as string (e.g., "34.20")
  satisNumeric: number; // Parsed price
  alis: string;
  alisNumeric: number;
}

/**
 * Fetch all currency types from the API
 */
export async function getCurrencyTypes(): Promise<CurrencyType[]> {
  try {
    const url = API_BASE_URL 
      ? `${API_BASE_URL}/api/v1/currency/types`
      : '/api/v1/currency/types';
    console.log('🔍 Fetching currency types:', url);

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    console.log('📡 Currency types response status:', response.status, response.statusText);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ Failed to fetch currency types:`, {
        status: response.status,
        statusText: response.statusText,
        error: errorText,
      });
      return [];
    }

    const data = await response.json();
    console.log('✅ Currency types received:', data);
    return data.currencyTypes || [];
  } catch (error: any) {
    console.error(`❌ Error fetching currency types:`, {
      error: error.message,
      stack: error.stack,
    });
    return [];
  }
}

/**
 * Fetch currency details by code
 */
export async function getCurrencyDetails(kod: string): Promise<CurrencyType | null> {
  if (!kod) {
    return null;
  }

  try {
    const url = API_BASE_URL 
      ? `${API_BASE_URL}/api/v1/currency/details?kod=${encodeURIComponent(kod)}`
      : `/api/v1/currency/details?kod=${encodeURIComponent(kod)}`;
    console.log('🔍 Fetching currency details:', url);

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    console.log('📡 Currency details response status:', response.status, response.statusText);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ Failed to get currency details:`, {
        status: response.status,
        statusText: response.statusText,
        error: errorText,
      });
      return null;
    }

    const data: CurrencyType = await response.json();
    console.log('✅ Currency details received:', data);
    return data;
  } catch (error: any) {
    console.error(`❌ Error getting currency details:`, {
      error: error.message,
      stack: error.stack,
      kod,
    });
    return null;
  }
}
