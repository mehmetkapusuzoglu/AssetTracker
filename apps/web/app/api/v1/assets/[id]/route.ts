import { NextRequest, NextResponse } from 'next/server';

// Disable caching for this route
export const dynamic = 'force-dynamic';
export const revalidate = 0;

/**
 * GET /api/v1/assets/:id
 * Get asset by ID
 * Note: In serverless environment, assets are stored in localStorage on client side
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    // In serverless environment, assets are stored in localStorage on client side
    // Return 404 - frontend will use localStorage as fallback
    return NextResponse.json(
      {
        error: 'Asset not found',
        id,
      },
      { status: 404 }
    );
  } catch (error: any) {
    console.error('Error getting asset:', error);
    return NextResponse.json(
      {
        error: 'Failed to get asset',
        message: error.message,
      },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/v1/assets/:id
 * Update an asset
 * Note: In serverless environment, assets are stored in localStorage on client side
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const updates = await request.json();

    // Remove id from updates if present (shouldn't be changed)
    delete updates.id;

    // In serverless environment, frontend handles localStorage
    // We just return the updated asset with the updates applied
    const updated = {
      id,
      ...updates,
    };

    return NextResponse.json(updated);
  } catch (error: any) {
    console.error('Error updating asset:', error);
    return NextResponse.json(
      {
        error: 'Failed to update asset',
        message: error.message,
      },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/v1/assets/:id
 * Delete an asset
 * Note: In serverless environment, assets are stored in localStorage on client side
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    // In serverless environment, frontend handles localStorage
    // We just return success
    return NextResponse.json({ message: 'Asset deleted', id });
  } catch (error: any) {
    console.error('Error deleting asset:', error);
    return NextResponse.json(
      {
        error: 'Failed to delete asset',
        message: error.message,
      },
      { status: 500 }
    );
  }
}
