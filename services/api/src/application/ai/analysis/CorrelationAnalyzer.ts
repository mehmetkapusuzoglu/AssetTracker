import {
  CorrelationAnalysis,
  AssetCorrelation,
  CategoryCorrelation,
  CorrelationMatrix,
  SignificantCorrelation,
  PriceHistoryEntry,
} from '../types';
import { AssetIdentifier, AssetType } from '../../../domain/value-objects/AssetIdentifier';
import { DateRange } from '../../../domain/value-objects/DateRange';

/**
 * Interface for correlation analysis
 */
export interface CorrelationAnalyzer {
  /**
   * Calculate correlations between assets
   */
  calculateCorrelations(
    priceHistory: PriceHistoryEntry[]
  ): Promise<CorrelationAnalysis>;

  /**
   * Calculate correlation between two assets
   */
  calculateAssetCorrelation(
    asset1: AssetIdentifier,
    asset2: AssetIdentifier,
    priceHistory: PriceHistoryEntry[],
    period: DateRange
  ): Promise<AssetCorrelation>;

  /**
   * Calculate correlation between asset categories
   */
  calculateCategoryCorrelation(
    category1: AssetType,
    category2: AssetType,
    priceHistory: PriceHistoryEntry[]
  ): Promise<CategoryCorrelation>;

  /**
   * Build correlation matrix for all assets
   */
  buildCorrelationMatrix(
    assets: AssetIdentifier[],
    priceHistory: PriceHistoryEntry[]
  ): Promise<CorrelationMatrix>;

  /**
   * Find significant correlations
   */
  findSignificantCorrelations(
    correlationMatrix: CorrelationMatrix,
    threshold: number,
    pValueThreshold: number
  ): Promise<SignificantCorrelation[]>;
}
