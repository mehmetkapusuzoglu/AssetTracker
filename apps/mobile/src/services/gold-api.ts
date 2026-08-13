import {API_BASE_URL} from '@/config';
import type {GoldType} from '@/types';

export type {GoldType};

export function isSilverGoldListItem(item: {
  kod?: string;
  widgetAciklama?: string;
  mobilAciklama?: string;
}): boolean {
  const kod = String(item?.kod ?? '').trim().toUpperCase();
  const blob = [item?.widgetAciklama, item?.mobilAciklama]
    .join(' ')
    .toLocaleLowerCase('tr-TR');
  return (
    kod === 'AG' ||
    kod.startsWith('AG') ||
    blob.includes('gümüş') ||
    blob.includes('gumus') ||
    blob.includes('silver')
  );
}

export async function getGoldTypes(): Promise<GoldType[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/gold/types`);
    if (!response.ok) return [];
    const data = await response.json();
    const goldTypes: GoldType[] = data.goldTypes || [];
    return goldTypes.filter(item => {
      const kod = String(item?.kod ?? '').trim();
      const label = String(
        item?.widgetAciklama || item?.mobilAciklama || '',
      ).trim();
      return Boolean(kod && label) && !isSilverGoldListItem(item);
    });
  } catch (error) {
    console.error('Error fetching gold types:', error);
    return [];
  }
}

export async function getGoldDetails(kod: string): Promise<GoldType | null> {
  if (!kod) return null;
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/v1/gold/details?kod=${encodeURIComponent(kod)}`,
    );
    if (!response.ok) return null;
    return (await response.json()) as GoldType;
  } catch (error) {
    console.error('Error fetching gold details:', error);
    return null;
  }
}
