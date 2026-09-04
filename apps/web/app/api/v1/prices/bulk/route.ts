import { NextRequest, NextResponse } from 'next/server';
import { fetchBulkMarketPrices } from '@/lib/bulk-market-prices';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const maxDuration = 30;

/**
 * POST /api/v1/prices/bulk
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { assets } = body;

    if (!Array.isArray(assets)) {
      return NextResponse.json({ error: 'assets must be an array' }, { status: 400 });
    }

    const { prices, unique } = await fetchBulkMarketPrices(assets);

    return NextResponse.json({
      prices,
      count: prices.length,
      total: unique,
      requested: assets.length,
      unique,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Bulk price update error:', error);
    return NextResponse.json(
      { error: 'Failed to update prices', message },
      { status: 500 },
    );
  }
}
