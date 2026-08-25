import {API_FALLBACK_URL, API_PRIMARY_URL} from '@/config';

let activeApiBaseUrl = API_PRIMARY_URL;

export function getApiBaseUrl(): string {
  return activeApiBaseUrl;
}

export function activateApiFallback(): void {
  if (activeApiBaseUrl !== API_FALLBACK_URL) {
    activeApiBaseUrl = API_FALLBACK_URL;
    if (__DEV__) {
      console.warn('[api] Using fallback origin:', API_FALLBACK_URL);
    }
  }
}

export function apiUrl(path: string, base = activeApiBaseUrl): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${base.replace(/\/$/, '')}${normalized}`;
}

/** Tries the primary origin first, then the legacy Vercel fallback on network/5xx errors. */
export async function fetchFromApi(
  path: string,
  init?: RequestInit,
): Promise<Response> {
  const bases =
    activeApiBaseUrl === API_FALLBACK_URL
      ? [API_FALLBACK_URL]
      : [API_PRIMARY_URL, API_FALLBACK_URL];

  let lastError: unknown;

  for (let index = 0; index < bases.length; index += 1) {
    const base = bases[index]!;
    const isLast = index === bases.length - 1;

    try {
      const response = await fetch(apiUrl(path, base), init);
      if (!response.ok && response.status >= 500 && !isLast) {
        continue;
      }
      if (base === API_FALLBACK_URL) {
        activateApiFallback();
      }
      return response;
    } catch (error) {
      lastError = error;
      if (isLast) {
        break;
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('API request failed');
}
