import {API_BASE_URL} from '@/config';
import type {Crypto, CryptoPrice} from '@/types';

export type {Crypto, CryptoPrice};

export async function getCryptoList(): Promise<Crypto[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/crypto`);
    if (!response.ok) return [];
    const data = await response.json();
    if (Array.isArray(data)) return data;
    if (Array.isArray(data.crypto)) return data.crypto;
    if (Array.isArray(data.data)) return data.data;
    return [];
  } catch (error) {
    console.error('Error fetching crypto list:', error);
    return [];
  }
}

export async function getCryptoPrice(
  symbol: string,
): Promise<CryptoPrice | null> {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/crypto-price/${encodeURIComponent(symbol)}?t=${Date.now()}`,
    );
    if (!response.ok) return null;
    const data = await response.json();
    const rawPrice = data.last_price ?? data.price ?? data.lastPrice;
    const lastPrice = rawPrice != null ? parseFloat(String(rawPrice)) : NaN;
    if (Number.isNaN(lastPrice)) return null;
    return {
      symbol: data.symbol || symbol,
      name: data.name || '',
      last_price: lastPrice,
      date: data.date || '',
      base_asset: data.base_asset || '',
      quote_asset: data.quote_asset || '',
    };
  } catch (error) {
    console.error('Error fetching crypto price:', error);
    return null;
  }
}
