/**
 * Server-only market quotes used by /api/v1/prices/{current,bulk}.
 * Mirrors the dedicated /api/fund-price and /api/crypto-price proxies.
 */

const FUND_API_BASE_URL = process.env.FUND_API_URL || 'https://asset-api-three.vercel.app';
const FUND_API_TOKEN = '550e8400-e29b-41d4-a716-446655440000';
const CRYPTO_API_BASE_URL = process.env.CRYPTO_API_URL || 'https://asset-api-three.vercel.app';
const CRYPTO_API_TOKEN = '550e8400-e29b-41d4-a716-446655440000';
const BINANCE_TICKER_URL = 'https://api.binance.com/api/v3/ticker/price';

export type QuotedPrice = { value: number; currency: string };

function parsePositiveNumber(raw: unknown): number | null {
  if (raw == null) return null;
  const value = parseFloat(String(raw));
  return Number.isFinite(value) && value > 0 ? value : null;
}

export async function fetchFundQuotedPrice(kod: string): Promise<QuotedPrice | null> {
  const targetUrl = `${FUND_API_BASE_URL}/api/fund-price/${encodeURIComponent(kod)}`;
  try {
    const response = await fetch(targetUrl, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${FUND_API_TOKEN}`,
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) {
      console.warn(`Fund price HTTP ${response.status} for ${kod}`);
      return null;
    }
    const data = await response.json();
    const value = parsePositiveNumber(data.son_fiyat ?? data.fiyat);
    if (value == null) return null;
    return { value, currency: 'TRY' };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Fund price error for ${kod}:`, message);
    return null;
  }
}

async function fetchCryptoFromUpstream(symbol: string): Promise<QuotedPrice | null> {
  const targetUrl = `${CRYPTO_API_BASE_URL}/api/crypto-price/${encodeURIComponent(symbol)}`;
  const response = await fetch(targetUrl, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${CRYPTO_API_TOKEN}`,
      'Content-Type': 'application/json',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
    },
    cache: 'no-store',
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) return null;
  const data = await response.json();
  const value = parsePositiveNumber(data.last_price ?? data.price ?? data.lastPrice);
  if (value == null) return null;
  const quote = String(data.quote_asset || '').toUpperCase();
  const currency = quote === 'TRY' ? 'TRY' : 'USD';
  return { value, currency };
}

async function fetchCryptoFromBinance(symbol: string): Promise<QuotedPrice | null> {
  const normalized = symbol.toUpperCase();
  const url = `${BINANCE_TICKER_URL}?symbol=${encodeURIComponent(normalized)}`;
  const response = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) return null;
  const data = await response.json();
  const value = parsePositiveNumber(data.price);
  if (value == null) return null;
  const currency = normalized.endsWith('TRY') ? 'TRY' : 'USD';
  return { value, currency };
}

export async function fetchCryptoQuotedPrice(symbol: string): Promise<QuotedPrice | null> {
  try {
    const upstream = await fetchCryptoFromUpstream(symbol);
    if (upstream) return upstream;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`Upstream crypto price failed for ${symbol}:`, message);
  }

  try {
    return await fetchCryptoFromBinance(symbol);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Binance crypto price error for ${symbol}:`, message);
    return null;
  }
}
