import type {SilverType} from '@/types';

export type {SilverType};

const SILVER_API_URL = 'https://static.altinkaynak.com/Gold';

type SilverData = {
  Alis: string;
  Satis: string;
  Kod: string;
  MobilAciklama: string;
  WidgetAciklama: string;
};

function parsePrice(priceStr: string): number {
  return parseFloat(priceStr.replace(/\./g, '').replace(',', '.'));
}

export async function getSilverData(): Promise<SilverType | null> {
  try {
    const response = await fetch(SILVER_API_URL);
    if (!response.ok) return null;
    const data: SilverData[] = await response.json();
    const silverItem = data.find(item => item.WidgetAciklama === 'Gl Gümüş');
    if (!silverItem) return null;
    return {
      kod: silverItem.Kod,
      widgetAciklama: silverItem.WidgetAciklama,
      mobilAciklama: silverItem.MobilAciklama,
      satis: silverItem.Satis,
      satisNumeric: parsePrice(silverItem.Satis),
      alis: silverItem.Alis,
      alisNumeric: parsePrice(silverItem.Alis),
    };
  } catch (error) {
    console.error('Error fetching silver data:', error);
    return null;
  }
}
