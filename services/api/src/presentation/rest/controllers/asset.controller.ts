import { Request, Response } from 'express';
import { assetStore, AssetData } from '../../../infrastructure/storage/AssetStore';

export class AssetController {
  async getAll(req: Request, res: Response) {
    try {
      const assets = assetStore.getAll();
      res.json({ assets });
    } catch (error: any) {
      console.error('Error getting assets:', error);
      res.status(500).json({
        error: 'Failed to get assets',
        message: error.message,
      });
    }
  }

  async getById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const asset = assetStore.getById(id);
      
      if (!asset) {
        return res.status(404).json({
          error: 'Asset not found',
          id,
        });
      }
      
      res.json(asset);
    } catch (error: any) {
      console.error('Error getting asset:', error);
      res.status(500).json({
        error: 'Failed to get asset',
        message: error.message,
      });
    }
  }

  async create(req: Request, res: Response) {
    try {
      const {
        type,
        symbol,
        name,
        quantity,
        purchasePrice,
        purchaseCurrency,
        purchaseDate,
      } = req.body;

      // Validation
      if (!type || !symbol || !name || !quantity || !purchasePrice || !purchaseDate) {
        return res.status(400).json({
          error: 'Missing required fields',
          required: ['type', 'symbol', 'name', 'quantity', 'purchasePrice', 'purchaseDate'],
        });
      }

      if (isNaN(parseFloat(quantity)) || parseFloat(quantity) <= 0) {
        return res.status(400).json({
          error: 'Invalid quantity',
          message: 'Quantity must be a positive number',
        });
      }

      if (isNaN(parseFloat(purchasePrice)) || parseFloat(purchasePrice) <= 0) {
        return res.status(400).json({
          error: 'Invalid purchase price',
          message: 'Purchase price must be a positive number',
        });
      }

      const assetData: Omit<AssetData, 'id'> = {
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

      const created = assetStore.create(assetData);
      res.status(201).json(created);
    } catch (error: any) {
      console.error('Error creating asset:', error);
      res.status(500).json({
        error: 'Failed to create asset',
        message: error.message,
      });
    }
  }

  async update(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const updates = req.body;

      // Remove id from updates if present (shouldn't be changed)
      delete updates.id;

      const updated = assetStore.update(id, updates);
      
      if (!updated) {
        return res.status(404).json({
          error: 'Asset not found',
          id,
        });
      }

      res.json(updated);
    } catch (error: any) {
      console.error('Error updating asset:', error);
      res.status(500).json({
        error: 'Failed to update asset',
        message: error.message,
      });
    }
  }

  async delete(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const deleted = assetStore.delete(id);
      
      if (!deleted) {
        return res.status(404).json({
          error: 'Asset not found',
          id,
        });
      }

      res.json({ message: 'Asset deleted', id });
    } catch (error: any) {
      console.error('Error deleting asset:', error);
      res.status(500).json({
        error: 'Failed to delete asset',
        message: error.message,
      });
    }
  }

  async updatePrice(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { currentPrice, currentCurrency } = req.body;

      const asset = assetStore.getById(id);
      if (!asset) {
        return res.status(404).json({
          error: 'Asset not found',
          id,
        });
      }

      if (currentPrice === undefined || isNaN(parseFloat(currentPrice))) {
        return res.status(400).json({
          error: 'Invalid current price',
          message: 'currentPrice must be a valid number',
        });
      }

      const newPrice = parseFloat(currentPrice);
      const newCurrency = currentCurrency || asset.currentCurrency;
      const newValue = asset.quantity * newPrice;
      const gain = newValue - (asset.quantity * asset.purchasePrice);
      const gainPercent = asset.purchasePrice > 0 
        ? ((newPrice - asset.purchasePrice) / asset.purchasePrice) * 100 
        : 0;

      const updated = assetStore.update(id, {
        currentPrice: newPrice,
        currentCurrency: newCurrency,
        currentValue: newValue,
        gain,
        gainPercent,
      });

      res.json({ message: 'Price updated', asset: updated });
    } catch (error: any) {
      console.error('Error updating asset price:', error);
      res.status(500).json({
        error: 'Failed to update asset price',
        message: error.message,
      });
    }
  }
}
