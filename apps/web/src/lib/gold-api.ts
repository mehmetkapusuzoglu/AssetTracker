const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export interface GoldType {
  kod: string;
  widgetAciklama: string;
  mobilAciklama: string;
  satis: string; // Price as string (e.g., "6.841,17")
  satisNumeric: number; // Parsed price
  alis: string;
  alisNumeric: number;
}

/**
 * Fetch all gold types from the API
 */
export async function getGoldTypes(): Promise<GoldType[]> {
  try {
    const url = `${API_BASE_URL}/api/v1/gold/types`;
    console.log('🔍 Fetching gold types:', url);

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    console.log('📡 Gold types response status:', response.status, response.statusText);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ Failed to fetch gold types:`, {
        status: response.status,
        statusText: response.statusText,
        error: errorText,
      });
      return [];
    }

    const data = await response.json();
    console.log('✅ Gold types received:', data);
    return data.goldTypes || [];
  } catch (error: any) {
    console.error(`❌ Error fetching gold types:`, {
      error: error.message,
      stack: error.stack,
    });
    return [];
  }
}

/**
 * Fetch gold details by code
 */
export async function getGoldDetails(kod: string): Promise<GoldType | null> {
  if (!kod) {
    return null;
  }

  try {
    const url = `${API_BASE_URL}/api/v1/gold/details?kod=${encodeURIComponent(kod)}`;
    console.log('🔍 Fetching gold details:', url);

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    console.log('📡 Gold details response status:', response.status, response.statusText);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ Failed to get gold details:`, {
        status: response.status,
        statusText: response.statusText,
        error: errorText,
      });
      return null;
    }

    const data: GoldType = await response.json();
    console.log('✅ Gold details received:', data);
    return data;
  } catch (error: any) {
    console.error(`❌ Error getting gold details:`, {
      error: error.message,
      stack: error.stack,
      kod,
    });
    return null;
  }
}
