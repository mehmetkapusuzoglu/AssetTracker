import { MarketPrice } from '../entities/MarketPrice';
import { MarketPriceId } from '../entities/MarketPriceId';
import { AssetIdentifier } from '../value-objects/AssetIdentifier';
import { DateRange } from '../value-objects/DateRange';
import { Price } from '../value-objects/Price';

/**
 * Market Price Repository Interface
 * Defines data access operations for MarketPrice aggregate
 */
export interface MarketPriceRepository {
  findById(id: MarketPriceId): Promise<MarketPrice | null>;
  findByIdentifier(identifier: AssetIdentifier): Promise<MarketPrice | null>;
  findAll(): Promise<MarketPrice[]>;
  save(marketPrice: MarketPrice): Promise<void>;
  findHistoricalPrices(
    identifier: AssetIdentifier,
    dateRange: DateRange
  ): Promise<Price[]>;
  delete(id: MarketPriceId): Promise<void>;
}
