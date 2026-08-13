// API URL configuration
// Strategy: Try Next.js API routes first (same origin), fallback to localhost:3001 only if explicitly set
const getApiBaseUrl = (): string => {
  // If explicitly set via env, use it
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL;
  }
  
  // Always prefer same-origin (Next.js API routes) in browser
  // This works in both development and production
  if (typeof window !== 'undefined') {
    return ''; // Empty string = same origin (relative URLs)
  }
  
  // Server-side: use same origin
  return '';
};

const API_BASE_URL = getApiBaseUrl();

export interface GoldType {
  kod: string;
  widgetAciklama: string;
  mobilAciklama: string;
  satis: string; // Price as string (e.g., "6.841,17")
  satisNumeric: number; // Parsed price
  alis: string;
  alisNumeric: number;
}

/** Altın Kaynak Gold feed mixes silver; keep those out of gold symbol pickers. */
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

/**
 * Fetch all gold types from the API
 */
export async function getGoldTypes(): Promise<GoldType[]> {
  try {
    const url = API_BASE_URL 
      ? `${API_BASE_URL}/api/v1/gold/types`
      : '/api/v1/gold/types';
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
    const goldTypes: GoldType[] = data.goldTypes || [];
    // Drop blank rows and silver entries (shown under Gümüş asset type instead)
    return goldTypes.filter((item) => {
      const kod = String(item?.kod ?? '').trim();
      const label = String(item?.widgetAciklama || item?.mobilAciklama || '').trim();
      return Boolean(kod && label) && !isSilverGoldListItem(item);
    });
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
    const url = API_BASE_URL 
      ? `${API_BASE_URL}/api/v1/gold/details?kod=${encodeURIComponent(kod)}`
      : `/api/v1/gold/details?kod=${encodeURIComponent(kod)}`;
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
