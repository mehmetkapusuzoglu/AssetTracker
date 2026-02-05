import { NextRequest, NextResponse } from 'next/server';

// Disable caching for this route
export const dynamic = 'force-dynamic';
export const revalidate = 0;

/**
 * GET /api/v1/assets
 * Get all assets
 * Note: In serverless environment, we return empty array as assets are stored in localStorage
 */
export async function GET(request: NextRequest) {
  try {
    // In serverless environment, assets are stored in localStorage on client side
    // Return empty array - frontend will use localStorage as fallback
    return NextResponse.json({ assets: [] });
  } catch (error: any) {
    console.error('Error getting assets:', error);
    return NextResponse.json(
      {
        error: 'Failed to get assets',
        message: error.message,
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/v1/assets
 * Create a new asset
 * Note: In serverless environment, assets are stored in localStorage on client side
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      type,
      symbol,
      name,
      quantity,
      purchasePrice,
      purchaseCurrency,
      purchaseDate,
    } = body;

    // Validation
    if (!type || !symbol || !name || !quantity || !purchasePrice || !purchaseDate) {
      return NextResponse.json(
        {
          error: 'Missing required fields',
          required: ['type', 'symbol', 'name', 'quantity', 'purchasePrice', 'purchaseDate'],
        },
        { status: 400 }
      );
    }

    if (isNaN(parseFloat(quantity)) || parseFloat(quantity) <= 0) {
      return NextResponse.json(
        {
          error: 'Invalid quantity',
          message: 'Quantity must be a positive number',
        },
        { status: 400 }
      );
    }

    if (isNaN(parseFloat(purchasePrice)) || parseFloat(purchasePrice) <= 0) {
      return NextResponse.json(
        {
          error: 'Invalid purchase price',
          message: 'Purchase price must be a positive number',
        },
        { status: 400 }
      );
    }

    // Generate ID
    const id = Date.now().toString() + '-' + Math.random().toString(36).substr(2, 9);

    // Create asset object
    const asset = {
      id,
      type,
      symbol: symbol.toUpperCase(),
      name,
      quantity: parseFloat(quantity),
      purchasePrice: parseFloat(purchasePrice),
      purchaseCurrency: purchaseCurrency || 'TRY',
      purchaseDate,
      currentPrice: parseFloat(purchasePrice), // Initially same as purchase price
      currentCurrency: purchaseCurrency || 'TRY',
      currentValue: parseFloat(quantity) * parseFloat(purchasePrice),
      currentValueInTRY: 0, // Will be calculated by frontend
      gain: 0,
      gainPercent: 0,
      gainInTRY: 0,
    };

    // In serverless environment, frontend handles localStorage
    // We just return the created asset
    return NextResponse.json(asset, { status: 201 });
  } catch (error: any) {
    console.error('Error creating asset:', error);
    return NextResponse.json(
      {
        error: 'Failed to create asset',
        message: error.message,
      },
      { status: 500 }
    );
  }
}
