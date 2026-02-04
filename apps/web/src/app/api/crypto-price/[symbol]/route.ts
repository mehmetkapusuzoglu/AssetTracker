import { NextRequest, NextResponse } from 'next/server';

// Disable caching for this route to always get fresh data
export const dynamic = 'force-dynamic';
export const revalidate = 0;

// Try 127.0.0.1 instead of localhost for better Node.js compatibility
const CRYPTO_API_BASE_URL = process.env.CRYPTO_API_URL || 'https://assetapi.onrender.com';
const CRYPTO_API_TOKEN = '550e8400-e29b-41d4-a716-446655440000';

/**
 * GET /api/crypto-price/[symbol]
 * Proxy request to crypto price API server
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { symbol: string } }
) {
  const { symbol } = params;
  const targetUrl = `${CRYPTO_API_BASE_URL}/api/crypto-price/${symbol}`;
  
  console.log('🔍 [Next.js API] Proxying crypto price request to:', targetUrl);

  if (!symbol) {
    return NextResponse.json(
      { error: 'Crypto symbol is required' },
      { status: 400 }
    );
  }

  try {
    const response = await fetch(targetUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${CRYPTO_API_TOKEN}`,
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      },
      cache: 'no-store', // Disable Next.js caching
      signal: AbortSignal.timeout(30000), // 30 second timeout
    });

    console.log('📡 [Next.js API] Crypto price response status:', response.status, response.statusText);

    if (!response.ok) {
      let errorText = '';
      try {
        errorText = await response.text();
      } catch (e) {
        errorText = 'Could not read error response';
      }
      
      console.error('❌ [Next.js API] Crypto price API returned error:', {
        symbol,
        status: response.status,
        statusText: response.statusText,
        error: errorText,
      });
      
      return NextResponse.json(
        { 
          error: `HTTP ${response.status}: ${response.statusText}`, 
          details: errorText,
          targetUrl: targetUrl,
        },
        { status: response.status }
      );
    }

    const data = await response.json();
    console.log('✅ [Next.js API] Crypto price received for', symbol, ':', data);
    return NextResponse.json(data);
  } catch (error: any) {
    console.error(`❌ [Next.js API] Error proxying crypto price request for ${symbol}:`, {
      error: error.message,
      name: error.name,
      targetUrl: targetUrl,
    });
    
    // Check if it's a network error or timeout
    if (error.name === 'AbortError' || error.message.includes('timeout') || error.message.includes('aborted')) {
      return NextResponse.json(
        { 
          error: 'Crypto API server timeout',
          message: `The crypto API server at ${targetUrl} did not respond within 30 seconds. Please check if the service is running and accessible.`,
          details: error.message,
          targetUrl: targetUrl,
        },
        { status: 504 } // Gateway Timeout
      );
    }
    
    if (error.message.includes('fetch failed') || error.message.includes('ECONNREFUSED') || error.message.includes('ENOTFOUND')) {
      return NextResponse.json(
        { 
          error: 'Failed to connect to crypto API server',
          message: `Cannot reach ${targetUrl}. Make sure the crypto API server is accessible.`,
          details: error.message,
          targetUrl: targetUrl,
        },
        { status: 503 } // Service Unavailable
      );
    }
    
    return NextResponse.json(
      { 
        error: 'Failed to fetch crypto price', 
        message: error.message,
        targetUrl: targetUrl,
      },
      { status: 500 }
    );
  }
}
