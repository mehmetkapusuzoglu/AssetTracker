import { NextRequest, NextResponse } from 'next/server';

// Disable caching for this route to always get fresh data
export const dynamic = 'force-dynamic';
export const revalidate = 0;

const CRYPTO_API_BASE_URL = process.env.CRYPTO_API_URL || 'https://asset-api-three.vercel.app';
const CRYPTO_API_TOKEN = '550e8400-e29b-41d4-a716-446655440000';
const BINANCE_TICKER_URL = 'https://api.binance.com/api/v3/ticker/price';

async function fetchFromUpstream(symbol: string) {
  const targetUrl = `${CRYPTO_API_BASE_URL}/api/crypto-price/${encodeURIComponent(symbol)}`;
  console.log('🔍 [Next.js API] Proxying crypto price request to:', targetUrl);

  const response = await fetch(targetUrl, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${CRYPTO_API_TOKEN}`,
      'Content-Type': 'application/json',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      Pragma: 'no-cache',
      Expires: '0',
    },
    cache: 'no-store',
    signal: AbortSignal.timeout(30000),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => 'Could not read error response');
    return { ok: false as const, status: response.status, errorText, targetUrl };
  }

  const data = await response.json();
  return { ok: true as const, data, targetUrl };
}

async function fetchFromBinance(symbol: string) {
  const normalized = symbol.toUpperCase();
  const url = `${BINANCE_TICKER_URL}?symbol=${encodeURIComponent(normalized)}`;
  console.log('🔁 [Next.js API] Falling back to Binance ticker:', url);

  const response = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => 'Could not read error response');
    return { ok: false as const, status: response.status, errorText, url };
  }

  const data = await response.json();
  const lastPrice = data.price != null ? parseFloat(String(data.price)) : null;

  if (lastPrice == null || Number.isNaN(lastPrice)) {
    return { ok: false as const, status: 502, errorText: 'Invalid Binance price payload', url };
  }

  // Match CryptoPrice schema expected by the UI
  const quoteAsset = normalized.endsWith('USDT')
    ? 'USDT'
    : normalized.endsWith('USD')
      ? 'USD'
      : normalized.endsWith('TRY')
        ? 'TRY'
        : normalized.endsWith('BTC')
          ? 'BTC'
          : '';
  const baseAsset = quoteAsset ? normalized.slice(0, -quoteAsset.length) : normalized;

  return {
    ok: true as const,
    data: {
      symbol: normalized,
      name: quoteAsset ? `${baseAsset}/${quoteAsset}` : normalized,
      last_price: lastPrice,
      date: new Date().toISOString(),
      base_asset: baseAsset || null,
      quote_asset: quoteAsset || null,
      source: 'binance',
    },
    url,
  };
}

/**
 * GET /api/crypto-price/[symbol]
 * Proxy request to crypto price API server, with Binance fallback
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { symbol: string } }
) {
  const { symbol } = params;

  if (!symbol) {
    return NextResponse.json(
      { error: 'Crypto symbol is required' },
      { status: 400 }
    );
  }

  try {
    const upstream = await fetchFromUpstream(symbol);
    if (upstream.ok) {
      console.log('✅ [Next.js API] Crypto price received for', symbol, ':', upstream.data);
      return NextResponse.json(upstream.data);
    }

    console.warn('⚠️ [Next.js API] Upstream crypto price failed, trying Binance fallback:', {
      symbol,
      status: upstream.status,
      error: upstream.errorText,
      targetUrl: upstream.targetUrl,
    });

    const fallback = await fetchFromBinance(symbol);
    if (fallback.ok) {
      console.log('✅ [Next.js API] Binance fallback price for', symbol, ':', fallback.data);
      return NextResponse.json(fallback.data);
    }

    return NextResponse.json(
      {
        error: `HTTP ${fallback.status}: Failed to fetch crypto price`,
        details: fallback.errorText,
        upstreamStatus: upstream.status,
        upstreamError: upstream.errorText,
        targetUrl: upstream.targetUrl,
        binanceUrl: fallback.url,
      },
      { status: fallback.status || 502 }
    );
  } catch (error: any) {
    console.error(`❌ [Next.js API] Error proxying crypto price request for ${symbol}:`, {
      error: error.message,
      name: error.name,
    });

    if (error.name === 'AbortError' || error.message?.includes('timeout') || error.message?.includes('aborted')) {
      return NextResponse.json(
        {
          error: 'Crypto API server timeout',
          message: `The crypto price request for ${symbol} timed out.`,
          details: error.message,
        },
        { status: 504 }
      );
    }

    if (
      error.message?.includes('fetch failed') ||
      error.message?.includes('ECONNREFUSED') ||
      error.message?.includes('ENOTFOUND')
    ) {
      return NextResponse.json(
        {
          error: 'Failed to connect to crypto price providers',
          message: error.message,
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        error: 'Failed to fetch crypto price',
        message: error.message,
      },
      { status: 500 }
    );
  }
}
