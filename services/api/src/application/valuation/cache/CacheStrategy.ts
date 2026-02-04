import { AssetType } from '../../../domain/value-objects/AssetIdentifier';

/**
 * Cache strategy for determining TTLs and cache behavior
 */
export class CacheStrategy {
  /**
   * Get TTL for price cache based on asset type
   */
  getPriceCacheTTL(assetType: AssetType): number {
    const ttlMap: Record<AssetType, number> = {
      [AssetType.STOCK]: 60, // 1 minute
      [AssetType.INDEX]: 60, // 1 minute
      [AssetType.CURRENCY]: 300, // 5 minutes
      [AssetType.GOLD]: 300, // 5 minutes
      [AssetType.SILVER]: 300, // 5 minutes
      [AssetType.CASH]: 3600, // 1 hour (static)
    };
    return ttlMap[assetType] || 60;
  }

  /**
   * Get TTL for exchange rate cache
   */
  getExchangeRateCacheTTL(): number {
    return 300; // 5 minutes
  }

  /**
   * Get TTL for valuation cache
   */
  getValuationCacheTTL(): number {
    return 60; // 1 minute
  }

  /**
   * Determine if cache should be used for operation
   */
  shouldUseCache(operation: string, timestamp?: Date): boolean {
    // Don't cache historical queries older than 1 day
    if (timestamp && this.isOlderThan(timestamp, 1)) {
      return false;
    }
    return true;
  }

  /**
   * Check if date is older than N days
   */
  private isOlderThan(date: Date, days: number): boolean {
    const now = new Date();
    const diffTime = now.getTime() - date.getTime();
    const diffDays = diffTime / (1000 * 60 * 60 * 24);
    return diffDays > days;
  }

  /**
   * Get cache key for price
   */
  getPriceCacheKey(identifier: string, timestamp?: Date): string {
    if (timestamp) {
      const dateStr = timestamp.toISOString().split('T')[0];
      return `price:${identifier}:${dateStr}`;
    }
    return `price:${identifier}:current`;
  }

  /**
   * Get cache key for valuation
   */
  getValuationCacheKey(
    portfolioId: string,
    currency: string,
    timestamp: Date
  ): string {
    const dateStr = timestamp.toISOString().split('T')[0];
    return `valuation:${portfolioId}:${currency}:${dateStr}`;
  }
}
