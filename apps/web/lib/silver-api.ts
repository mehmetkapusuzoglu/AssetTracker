/**
 * Silver API client — uses same-origin Next.js proxy (not Altın Kaynak directly)
 * so browser CORS cannot block auto-fill.
 */

export interface SilverType {
  kod: string;
  widgetAciklama: string;
  mobilAciklama: string;
  satis: string;
  satisNumeric: number;
  alis: string;
  alisNumeric: number;
}

const getApiBaseUrl = (): string => {
  if (process.env.NEXT_PUBLIC_API_URL) return process.env.NEXT_PUBLIC_API_URL;
  return '';
};

const API_BASE_URL = getApiBaseUrl();

function silverUrl(path: string): string {
  return API_BASE_URL ? `${API_BASE_URL}${path}` : path;
}

export async function getSilverData(): Promise<SilverType | null> {
  try {
    const response = await fetch(silverUrl('/api/v1/silver'), {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
    if (!response.ok) return null;
    const data = await response.json();
    return (data?.silver as SilverType) || null;
  } catch (error) {
    console.error('Error fetching silver data:', error);
    return null;
  }
}

export async function getSilverTypes(): Promise<SilverType[]> {
  try {
    const response = await fetch(silverUrl('/api/v1/silver/types'), {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
    if (!response.ok) return [];
    const data = await response.json();
    return Array.isArray(data?.silverTypes) ? data.silverTypes : [];
  } catch (error) {
    console.error('Error fetching silver types:', error);
    return [];
  }
}
