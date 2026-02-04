/**
 * Fund API client for fetching fund list and prices
 * Uses Next.js API routes to proxy requests and avoid CORS issues
 */

// Use Next.js API routes instead of direct connection to avoid CORS
const FUND_API_BASE_URL = typeof window !== 'undefined' ? '' : 'http://localhost:8000'; // Empty string means same origin (Next.js API route)
const FUND_API_TOKEN = '550e8400-e29b-41d4-a716-446655440000';

export interface Fund {
  fon_kodu: string;
  fon_adi: string;
  [key: string]: any; // Allow other properties
}

export interface FundPrice {
  fon_kodu: string;
  fon_adi: string;
  son_fiyat: number;
  tarih: string;
  [key: string]: any; // Allow other properties
}

/**
 * Fetch list of available funds
 */
export async function getFundList(): Promise<Fund[]> {
  // Use Next.js API route to proxy the request (avoids CORS issues)
  const url = '/api/funds';
  console.log('🔍 Fetching fund list from:', url);
  
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    console.log('📡 Fund list response status:', response.status, response.statusText);
    console.log('📡 Fund list response URL:', response.url);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Failed to fetch funds:', {
        status: response.status,
        statusText: response.statusText,
        url: response.url,
        error: errorText,
      });
      throw new Error(`HTTP ${response.status}: ${response.statusText} - ${errorText}`);
    }

    const data = await response.json();
    console.log('📦 Raw fund list response:', data);
    console.log('📦 Response type:', Array.isArray(data) ? 'Array' : typeof data);
    
    // Handle both array and object with funds property
    let funds: Fund[] = [];
    if (Array.isArray(data)) {
      funds = data;
      console.log('✅ Parsed as array, found', funds.length, 'funds');
    } else if (data.funds && Array.isArray(data.funds)) {
      funds = data.funds;
      console.log('✅ Parsed as object.funds, found', funds.length, 'funds');
    } else if (data.data && Array.isArray(data.data)) {
      funds = data.data;
      console.log('✅ Parsed as object.data, found', funds.length, 'funds');
    } else {
      console.warn('⚠️ Unexpected fund list format:', data);
      console.warn('⚠️ Expected: array, {funds: array}, or {data: array}');
    }
    
    if (funds.length > 0) {
      console.log('✅ First fund example:', funds[0]);
    } else {
      console.warn('⚠️ Fund list is empty');
    }
    
    return funds;
  } catch (error: any) {
    console.error('❌ Error fetching fund list:', {
      error: error.message,
      stack: error.stack,
      url,
    });
    throw error; // Re-throw to allow caller to handle
  }
}

/**
 * Fetch current price for a specific fund
 */
export async function getFundPrice(fundKod: string): Promise<FundPrice | null> {
  try {
    // Use Next.js API route to proxy the request (avoids CORS issues)
    const response = await fetch(`/api/fund-price/${fundKod}?t=${Date.now()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
      },
      cache: 'no-store', // Disable browser caching
    });

    if (!response.ok) {
      console.error(`Failed to fetch fund price for ${fundKod}: ${response.status} ${response.statusText}`);
      return null;
    }

    const data = await response.json();
    console.log('📦 Raw fund price response:', data);
    
    // Handle the new API format: { fon_kodu, fon_adi, son_fiyat, tarih }
    if (data.son_fiyat !== undefined) {
      return {
        fon_kodu: data.fon_kodu || fundKod,
        fon_adi: data.fon_adi || '',
        son_fiyat: data.son_fiyat,
        tarih: data.tarih || '',
        ...data,
      };
    }
    
    // Fallback for old format (backward compatibility)
    if (data.fiyat !== undefined) {
      console.warn('⚠️ Using old API format (fiyat), please update to new format (son_fiyat)');
      return {
        fon_kodu: data.fon_kodu || fundKod,
        fon_adi: data.fon_adi || '',
        son_fiyat: data.fiyat,
        tarih: data.tarih || '',
        ...data,
      };
    }
    
    console.warn('⚠️ Unexpected fund price format:', data);
    return null;
  } catch (error) {
    console.error(`Error fetching fund price for ${fundKod}:`, error);
    return null;
  }
}
