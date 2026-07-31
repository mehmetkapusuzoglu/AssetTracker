import { Request, Response } from 'express';
import axios from 'axios';
import { PriceProviderFactoryImpl } from '../../../infrastructure/price-providers/PriceProviderFactoryImpl';
import { AssetIdentifier, AssetType } from '../../../domain/value-objects/AssetIdentifier';

const BIST_API_BASE_URL = process.env.BIST_API_URL || 'https://asset-api-three.vercel.app';
const BIST_API_KEY = process.env.BIST_API_KEY || '550e8400-e29b-41d4-a716-446655440000';

export class PriceController {
  private priceProviderFactory: PriceProviderFactoryImpl;

  constructor() {
    this.priceProviderFactory = new PriceProviderFactoryImpl();
  }

  /**
   * Get current price for an asset
   */
  async getCurrentPrice(req: Request, res: Response) {
    try {
      const { type, symbol } = req.query;

      if (!type || !symbol) {
        return res.status(400).json({
          error: 'Missing required parameters: type and symbol',
        });
      }

      // Handle STOCK type with BIST API
      if (type.toUpperCase() === 'STOCK') {
        try {
          console.log(`🔍 Getting BIST stock price for: ${symbol}`);
          console.log(`🔍 Getting BIST stock price for: ${symbol}`);
          const response = await axios.get(
            `${BIST_API_BASE_URL}/api/bist-stock-price/${encodeURIComponent(symbol as string)}`,
            { 
              timeout: 5000,
              headers: {
                'X-API-Key': BIST_API_KEY,
                'Authorization': `Bearer ${BIST_API_KEY}`,
                'api-key': BIST_API_KEY,
                'Content-Type': 'application/json',
              },
            }
          );
          
          console.log(`📡 BIST API response:`, {
            status: response.status,
            last_price: response.data.last_price,
            name: response.data.name,
          });

          const lastPrice = response.data.last_price;
          if (!lastPrice) {
            return res.status(404).json({
              error: 'Price not found',
              type,
              symbol,
            });
          }

          return res.json({
            type,
            symbol,
            price: {
              value: parseFloat(String(lastPrice)),
              currency: response.data.currency || 'TRY',
              timestamp: new Date().toISOString(),
            },
          });
        } catch (apiError: any) {
          console.error(`❌ BIST API error for ${symbol}:`, apiError);
          return res.status(404).json({
            error: 'Price not found',
            type,
            symbol,
          });
        }
      }

      // Map frontend types to backend types for other asset types
      const typeMap: Record<string, AssetType> = {
        'GOLD': AssetType.GOLD,
        'SILVER': AssetType.SILVER,
        'CURRENCY': AssetType.CURRENCY,
        'CASH': AssetType.CASH,
        'gold': AssetType.GOLD,
        'silver': AssetType.SILVER,
        'currency': AssetType.CURRENCY,
        'cash': AssetType.CASH,
      };

      const assetType = typeMap[type as string];
      if (!assetType) {
        return res.status(400).json({
          error: `Invalid asset type: ${type}`,
        });
      }

      const identifier = AssetIdentifier.create(assetType, symbol as string);

      try {
        const provider = this.priceProviderFactory.getProvider(assetType);
        const price = await provider.getCurrentPrice(identifier);

        if (!price) {
          return res.status(404).json({
            error: 'Price not found',
            type,
            symbol,
          });
        }

        res.json({
          type,
          symbol,
          price: {
            value: price.value.amount,
            currency: price.value.currency.code,
            timestamp: price.timestamp.toISOString(),
          },
        });
      } catch (providerError: any) {
        console.error(`Provider error for ${type}:${symbol}:`, providerError);
        return res.status(500).json({
          error: 'Provider error',
          message: providerError.message,
          type,
          symbol,
        });
      }
    } catch (error: any) {
      console.error('Price controller error:', error);
      res.status(500).json({
        error: 'Failed to fetch price',
        message: error.message,
      });
    }
  }

  /**
   * Update prices for multiple assets
   */
  async updatePrices(req: Request, res: Response) {
    try {
      const { assets } = req.body; // Array of { type, symbol }

      if (!Array.isArray(assets)) {
        return res.status(400).json({
          error: 'assets must be an array',
        });
      }

      // Map frontend types to backend types
      const typeMap: Record<string, AssetType> = {
        'STOCK': AssetType.STOCK,
        'GOLD': AssetType.GOLD,
        'SILVER': AssetType.SILVER,
        'CURRENCY': AssetType.CURRENCY,
        'CASH': AssetType.CASH,
        'stock': AssetType.STOCK,
        'gold': AssetType.GOLD,
        'silver': AssetType.SILVER,
        'currency': AssetType.CURRENCY,
        'cash': AssetType.CASH,
      };

      const results = [];

      for (const asset of assets) {
        try {
          // Handle STOCK type with BIST API
          if (asset.type.toUpperCase() === 'STOCK') {
            try {
              console.log(`🔍 Getting BIST stock price for bulk update: ${asset.symbol}`);
              const response = await axios.get(
                `${BIST_API_BASE_URL}/api/bist-stock-price/${encodeURIComponent(asset.symbol)}`,
                { 
                  timeout: 5000,
                  headers: {
                    'X-API-Key': BIST_API_KEY,
                    'Authorization': `Bearer ${BIST_API_KEY}`,
                    'api-key': BIST_API_KEY,
                    'Content-Type': 'application/json',
                  },
                }
              );
              
              console.log(`📡 BIST API response for ${asset.symbol}:`, {
                status: response.status,
                last_price: response.data.last_price,
                name: response.data.name,
              });

              const lastPrice = response.data.last_price;
              if (lastPrice) {
                results.push({
                  type: asset.type,
                  symbol: asset.symbol,
                  price: {
                    value: parseFloat(String(lastPrice)),
                    currency: response.data.currency || 'TRY',
                    timestamp: new Date().toISOString(),
                  },
                });
              } else {
                console.warn(`No price found for ${asset.type}:${asset.symbol}`);
              }
            } catch (apiError: any) {
              console.error(`BIST API error for ${asset.symbol}:`, apiError.message);
              // Continue with other assets
            }
            continue; // Skip provider logic for stocks
          }

          const assetType = typeMap[asset.type as string];
          if (!assetType) {
            console.warn(`Invalid asset type: ${asset.type}`);
            continue;
          }

          // CASH assets don't need price updates - they're already in TRY and have no price change
          if (assetType === AssetType.CASH) {
            console.log(`ℹ️ Skipping CASH asset ${asset.symbol} - no price update needed`);
            continue;
          }

          const identifier = AssetIdentifier.create(assetType, asset.symbol);

          try {
            const provider = this.priceProviderFactory.getProvider(assetType);
            const price = await provider.getCurrentPrice(identifier);

            if (price) {
              results.push({
                type: asset.type,
                symbol: asset.symbol,
                price: {
                  value: price.value.amount,
                  currency: price.value.currency.code,
                  timestamp: price.timestamp.toISOString(),
                },
              });
            } else {
              console.warn(`No price found for ${asset.type}:${asset.symbol}`);
            }
          } catch (providerError: any) {
            console.error(`Provider error for ${asset.type}:${asset.symbol}:`, providerError.message);
            // Continue with other assets
          }
        } catch (error) {
          console.error(`Failed to fetch price for ${asset.symbol}:`, error);
        }
      }

      res.json({
        prices: results,
        count: results.length,
        total: assets.length,
      });
    } catch (error: any) {
      console.error('Bulk price update error:', error);
      res.status(500).json({
        error: 'Failed to update prices',
        message: error.message,
      });
    }
  }
}
