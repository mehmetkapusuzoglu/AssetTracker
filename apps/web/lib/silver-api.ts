/**
 * Silver API client for fetching silver data from Altın Kaynak
 * Uses the same endpoint as gold: https://static.altinkaynak.com/Gold
 */

interface SilverData {
  Id: number;
  Alis: string; // Buy price as string (e.g., "7.073,81")
  Satis: string; // Sell price as string (e.g., "7.105,47")
  Kod: string; // Code (symbol)
  Aciklama: string; // Description
  MobilAciklama: string; // Mobile description (name)
  GuncellenmeZamani: string; // Update time
  Main: boolean;
  DataGroup: number;
  WebGroup: number | null;
  WidgetAciklama: string; // Widget description (we'll search for "Gl Gümüş")
  Change: number;
}

export interface SilverType {
  kod: string;
  widgetAciklama: string;
  mobilAciklama: string;
  satis: string; // Price as string (e.g., "7.105,47")
  satisNumeric: number; // Parsed price
  alis: string;
  alisNumeric: number;
}

const SILVER_API_URL = 'https://static.altinkaynak.com/Gold';

/**
 * Fetch silver data from Altın Kaynak API
 * Searches for the item with WidgetAciklama = "Gl Gümüş"
 */
export async function getSilverData(): Promise<SilverType | null> {
  try {
    console.log('🔍 Fetching silver data from:', SILVER_API_URL);
    
    const response = await fetch(SILVER_API_URL, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    console.log('📡 Silver API response status:', response.status, response.statusText);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ Failed to fetch silver data:`, {
        status: response.status,
        statusText: response.statusText,
        error: errorText,
      });
      return null;
    }

    const data: SilverData[] = await response.json();
    console.log('✅ Silver API data received:', data.length, 'items');

    // Find the item with WidgetAciklama = "Gl Gümüş"
    const silverItem = data.find(item => item.WidgetAciklama === 'Gl Gümüş');
    
    if (!silverItem) {
      console.warn('⚠️ Silver item with WidgetAciklama "Gl Gümüş" not found');
      console.log('Available WidgetAciklama values:', [...new Set(data.map(item => item.WidgetAciklama))]);
      return null;
    }

    console.log('✅ Found silver item:', silverItem);

    // Parse prices (Turkish format: "7.105,47" -> 7105.47)
    const parsePrice = (priceStr: string): number => {
      return parseFloat(priceStr.replace(/\./g, '').replace(',', '.'));
    };

    const silverType: SilverType = {
      kod: silverItem.Kod,
      widgetAciklama: silverItem.WidgetAciklama,
      mobilAciklama: silverItem.MobilAciklama,
      satis: silverItem.Satis,
      satisNumeric: parsePrice(silverItem.Satis),
      alis: silverItem.Alis,
      alisNumeric: parsePrice(silverItem.Alis),
    };

    console.log('✅ Parsed silver data:', silverType);
    return silverType;
  } catch (error: any) {
    console.error(`❌ Error fetching silver data:`, {
      error: error.message,
      stack: error.stack,
    });
    return null;
  }
}
