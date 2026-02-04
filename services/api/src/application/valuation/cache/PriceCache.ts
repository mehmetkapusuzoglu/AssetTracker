import { AssetIdentifier } from '../../../domain/value-objects/AssetIdentifier';
import { Price } from '../../../domain/value-objects/Price';

/**
 * Cache interface for prices
 */
export interface PriceCache {
  /**
   * Get cached price
   */
  getPrice(identifier: AssetIdentifier, timestamp?: Date): Promise<Price | null>;

  /**
   * Set price in cache
   */
  setPrice(
    identifier: AssetIdentifier,
    price: Price,
    ttlSeconds: number
  ): Promise<void>;

  /**
   * Invalidate cached price
   */
  invalidatePrice(identifier: AssetIdentifier): Promise<void>;

  /**
   * Clear all cached prices
   */
  clear(): Promise<void>;

  /**
   * Get cache statistics
   */
  getStats(): Promise<CacheStats>;
}

export interface CacheStats {
  hitCount: number;
  missCount: number;
  size: number;
  hitRate: number;
}
