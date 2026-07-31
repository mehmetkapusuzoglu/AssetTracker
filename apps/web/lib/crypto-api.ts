/**
 * Crypto API client for fetching crypto list and prices
 * Uses Next.js API routes to proxy requests and avoid CORS issues
 */

// Use Next.js API routes instead of direct connection to avoid CORS
const CRYPTO_API_BASE_URL = typeof window !== 'undefined' ? '' : 'http://localhost:8000'; // Empty string means same origin (Next.js API route)
const CRYPTO_API_TOKEN = '550e8400-e29b-41d4-a716-446655440000';

export interface Crypto {
  symbol: string;
  name: string;
  base_asset: string;
  quote_asset: string;
  [key: string]: any; // Allow other properties
}

export interface CryptoPrice {
  symbol: string;
  name: string;
  last_price: number;
  date: string;
  base_asset: string;
  quote_asset: string;
  [key: string]: any; // Allow other properties
}

/**
 * Fetch list of available cryptocurrencies
 */
export async function getCryptoList(): Promise<Crypto[]> {
  // Use Next.js API route to proxy the request (avoids CORS issues)
  const url = '/api/crypto';
  console.log('🔍 Fetching crypto list from:', url);
  
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${CRYPTO_API_TOKEN}`,
      },
    });

    console.log('📡 Crypto list response status:', response.status, response.statusText);
    console.log('📡 Crypto list response URL:', response.url);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Failed to fetch crypto list:', {
        status: response.status,
        statusText: response.statusText,
        url: response.url,
        error: errorText,
      });
      throw new Error(`HTTP ${response.status}: ${response.statusText} - ${errorText}`);
    }

    const data = await response.json();
    console.log('📦 Raw crypto list response:', data);
    console.log('📦 Response type:', Array.isArray(data) ? 'Array' : typeof data);
    
    // Handle both array and object with crypto property
    let cryptos: Crypto[] = [];
    if (Array.isArray(data)) {
      cryptos = data;
      console.log('✅ Parsed as array, found', cryptos.length, 'cryptos');
    } else if (data.crypto && Array.isArray(data.crypto)) {
      cryptos = data.crypto;
      console.log('✅ Parsed as object.crypto, found', cryptos.length, 'cryptos');
    } else if (data.data && Array.isArray(data.data)) {
      cryptos = data.data;
      console.log('✅ Parsed as object.data, found', cryptos.length, 'cryptos');
    } else {
      console.warn('⚠️ Unexpected crypto list format:', data);
      console.warn('⚠️ Expected: array, {crypto: array}, or {data: array}');
    }
    
    if (cryptos.length > 0) {
      console.log('✅ First crypto example:', cryptos[0]);
    } else {
      console.warn('⚠️ Crypto list is empty');
    }
    
    return cryptos;
  } catch (error: any) {
    console.error('❌ Error fetching crypto list:', {
      error: error.message,
      stack: error.stack,
      url,
    });
    throw error; // Re-throw to allow caller to handle
  }
}

/**
 * Fetch current price for a specific cryptocurrency
 */
export async function getCryptoPrice(symbol: string): Promise<CryptoPrice | null> {
  try {
    // Use Next.js API route to proxy the request (avoids CORS issues)
    const response = await fetch(`/api/crypto-price/${symbol}?t=${Date.now()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${CRYPTO_API_TOKEN}`,
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
      },
      cache: 'no-store', // Disable browser caching
    });

    if (!response.ok) {
      console.error(`Failed to fetch crypto price for ${symbol}: ${response.status} ${response.statusText}`);
      return null;
    }

    const data = await response.json();
    console.log('📦 Raw crypto price response:', data);

    const rawPrice = data.last_price ?? data.price ?? data.lastPrice;
    const lastPrice = rawPrice != null ? parseFloat(String(rawPrice)) : NaN;

    // Handle the API format: { symbol, name, last_price, date, base_asset, quote_asset }
    if (!Number.isNaN(lastPrice)) {
      return {
        symbol: data.symbol || symbol,
        name: data.name || '',
        last_price: lastPrice,
        date: data.date || '',
        base_asset: data.base_asset || '',
        quote_asset: data.quote_asset || '',
      };
    }

    console.warn('⚠️ Unexpected crypto price format:', data);
    return null;
  } catch (error) {
    console.error(`Error fetching crypto price for ${symbol}:`, error);
    return null;
  }
}
