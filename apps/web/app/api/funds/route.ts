import { NextRequest, NextResponse } from 'next/server';

// Disable caching for this route
export const dynamic = 'force-dynamic';
export const revalidate = 0;

// Try 127.0.0.1 instead of localhost for better Node.js compatibility
const FUND_API_BASE_URL = process.env.FUND_API_URL || 'https://asset-api-three.vercel.app';
const FUND_API_TOKEN = '550e8400-e29b-41d4-a716-446655440000';

/**
 * GET /api/funds
 * Proxy request to fund API server
 */
export async function GET(request: NextRequest) {
  const targetUrl = `${FUND_API_BASE_URL}/api/funds`;
  console.log('🔍 [Next.js API] Proxying request to:', targetUrl);
  console.log('🔑 [Next.js API] Using token:', FUND_API_TOKEN.substring(0, 10) + '...');
  
  try {
    const response = await fetch(targetUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${FUND_API_TOKEN}`,
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      },
      cache: 'no-store', // Disable Next.js caching
      signal: AbortSignal.timeout(30000), // 30 second timeout (increased for slow responses)
    });

    console.log('📡 [Next.js API] Response status:', response.status, response.statusText);
    console.log('📡 [Next.js API] Response URL:', response.url);

    if (!response.ok) {
      let errorText = '';
      try {
        errorText = await response.text();
      } catch (e) {
        errorText = 'Could not read error response';
      }
      
      console.error('❌ [Next.js API] Fund API returned error:', {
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
    console.log('✅ [Next.js API] Fund list received:', Array.isArray(data) ? `${data.length} funds` : 'non-array response');
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('❌ [Next.js API] Error proxying fund list request:', {
      error: error.message,
      name: error.name,
      stack: error.stack,
      targetUrl: targetUrl,
    });
    
    // Check if it's a network error or timeout
    if (error.name === 'AbortError' || error.message.includes('timeout') || error.message.includes('aborted')) {
      return NextResponse.json(
        { 
          error: 'Fund API server timeout',
          message: `The fund API server at ${targetUrl} did not respond within 30 seconds. Please check if the service is running and accessible.`,
          details: error.message,
          targetUrl: targetUrl,
        },
        { status: 504 } // Gateway Timeout
      );
    }
    
    if (error.message.includes('fetch failed') || error.message.includes('ECONNREFUSED') || error.message.includes('ENOTFOUND')) {
      return NextResponse.json(
        { 
          error: 'Failed to connect to fund API server',
          message: `Cannot reach ${targetUrl}. Make sure the fund API server is accessible.`,
          details: error.message,
          targetUrl: targetUrl,
        },
        { status: 503 } // Service Unavailable
      );
    }
    
    return NextResponse.json(
      { 
        error: 'Failed to fetch fund list', 
        message: error.message,
        targetUrl: targetUrl,
      },
      { status: 500 }
    );
  }
}
