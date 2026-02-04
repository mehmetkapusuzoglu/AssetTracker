import { AssetIdentifier, AssetType } from '../../../domain/value-objects/AssetIdentifier';
import { Price } from '../../../domain/value-objects/Price';
import { DateRange } from '../../../domain/value-objects/DateRange';

/**
 * Interface for market price providers
 * Implementations fetch prices from external APIs
 */
export interface MarketPriceProvider {
  /**
   * Fetch current price for an asset
   */
  getCurrentPrice(identifier: AssetIdentifier): Promise<Price | null>;

  /**
   * Fetch prices for multiple assets (batch operation)
   */
  getCurrentPrices(
    identifiers: AssetIdentifier[]
  ): Promise<Map<AssetIdentifier, Price>>;

  /**
   * Fetch historical price for a specific date
   */
  getHistoricalPrice(
    identifier: AssetIdentifier,
    date: Date
  ): Promise<Price | null>;

  /**
   * Fetch historical prices for a date range
   */
  getHistoricalPrices(
    identifier: AssetIdentifier,
    dateRange: DateRange
  ): Promise<Price[]>;

  /**
   * Get provider name for logging/monitoring
   */
  getName(): string;

  /**
   * Check if provider supports asset type
   */
  supports(assetType: AssetType): boolean;

  /**
   * Check if provider is available
   */
  isAvailable(): Promise<boolean>;
}
