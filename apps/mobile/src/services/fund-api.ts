import {API_BASE_URL} from '@/config';
import type {Fund, FundPrice} from '@/types';

export type {Fund, FundPrice};

export async function getFundList(): Promise<Fund[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/funds`);
    if (!response.ok) return [];
    const data = await response.json();
    if (Array.isArray(data)) return data;
    if (Array.isArray(data.funds)) return data.funds;
    if (Array.isArray(data.data)) return data.data;
    return [];
  } catch (error) {
    console.error('Error fetching fund list:', error);
    return [];
  }
}

export async function getFundPrice(fundKod: string): Promise<FundPrice | null> {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/fund-price/${encodeURIComponent(fundKod)}?t=${Date.now()}`,
    );
    if (!response.ok) return null;
    const data = await response.json();
    if (data.son_fiyat !== undefined) {
      return {
        fon_kodu: data.fon_kodu || fundKod,
        fon_adi: data.fon_adi || '',
        son_fiyat: data.son_fiyat,
        tarih: data.tarih || '',
      };
    }
    if (data.fiyat !== undefined) {
      return {
        fon_kodu: data.fon_kodu || fundKod,
        fon_adi: data.fon_adi || '',
        son_fiyat: data.fiyat,
        tarih: data.tarih || '',
      };
    }
    return null;
  } catch (error) {
    console.error('Error fetching fund price:', error);
    return null;
  }
}
