import {API_BASE_URL} from '@/config';
import type {CurrencyType} from '@/types';

export type {CurrencyType};

export async function getCurrencyTypes(): Promise<CurrencyType[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/currency/types`);
    if (!response.ok) return [];
    const data = await response.json();
    return data.currencyTypes || [];
  } catch (error) {
    console.error('Error fetching currency types:', error);
    return [];
  }
}

export async function getCurrencyDetails(
  kod: string,
): Promise<CurrencyType | null> {
  if (!kod) return null;
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/v1/currency/details?kod=${encodeURIComponent(kod)}`,
    );
    if (!response.ok) return null;
    return (await response.json()) as CurrencyType;
  } catch (error) {
    console.error('Error fetching currency details:', error);
    return null;
  }
}
