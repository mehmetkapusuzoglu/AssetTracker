import {API_BASE_URL} from '@/config';
import type {SilverType} from '@/types';

export type {SilverType};

type AltinItem = {
  Alis: string;
  Satis: string;
  Kod: string;
  MobilAciklama?: string;
  WidgetAciklama?: string;
  Aciklama?: string;
  Main?: boolean;
};

function parsePrice(priceStr: string): number {
  const parsed = parseFloat(
    String(priceStr || '0')
      .replace(/\./g, '')
      .replace(',', '.'),
  );
  return Number.isFinite(parsed) ? parsed : 0;
}

function isSilverItem(item: AltinItem): boolean {
  const kod = String(item.Kod || '')
    .trim()
    .toUpperCase();
  const blob = [item.WidgetAciklama, item.MobilAciklama, item.Aciklama]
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

function mapSilver(item: AltinItem): SilverType {
  return {
    kod: item.Kod,
    widgetAciklama: item.WidgetAciklama || item.MobilAciklama || item.Kod,
    mobilAciklama: item.MobilAciklama || item.WidgetAciklama || item.Kod,
    satis: item.Satis,
    satisNumeric: parsePrice(item.Satis),
    alis: item.Alis,
    alisNumeric: parsePrice(item.Alis),
  };
}

function pickDefault(list: AltinItem[]): AltinItem | undefined {
  const silvers = list.filter(isSilverItem).filter(item => parsePrice(item.Satis) > 0);
  return (
    silvers.find(item => String(item.Kod).toUpperCase() === 'AG') ||
    silvers.find(item => {
      const blob = [item.WidgetAciklama, item.MobilAciklama]
        .join(' ')
        .toLocaleLowerCase('tr-TR');
      return blob.includes('gl gümüş') || blob.includes('gl gumus');
    }) ||
    silvers.find(item => item.Main) ||
    silvers[0]
  );
}

async function getSilverFromAltinkaynak(): Promise<SilverType | null> {
  const response = await fetch('https://static.altinkaynak.com/Gold');
  if (!response.ok) return null;
  const data: AltinItem[] = await response.json();
  const item = pickDefault(Array.isArray(data) ? data : []);
  return item ? mapSilver(item) : null;
}

export async function getSilverData(): Promise<SilverType | null> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/silver`);
    if (response.ok) {
      const data = await response.json();
      if (data?.silver?.satisNumeric > 0) {
        return data.silver as SilverType;
      }
    }
  } catch {
    // Fall through to Altın Kaynak.
  }

  try {
    return await getSilverFromAltinkaynak();
  } catch (error) {
    console.error('Error fetching silver data:', error);
    return null;
  }
}

export async function getSilverTypes(): Promise<SilverType[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/silver/types`);
    if (response.ok) {
      const data = await response.json();
      if (Array.isArray(data?.silverTypes) && data.silverTypes.length > 0) {
        return data.silverTypes;
      }
    }
  } catch {
    // Fall through.
  }

  try {
    const response = await fetch('https://static.altinkaynak.com/Gold');
    if (!response.ok) return [];
    const data: AltinItem[] = await response.json();
    return (Array.isArray(data) ? data : [])
      .filter(isSilverItem)
      .filter(item => parsePrice(item.Satis) > 0)
      .map(mapSilver);
  } catch (error) {
    console.error('Error fetching silver types:', error);
    return [];
  }
}
