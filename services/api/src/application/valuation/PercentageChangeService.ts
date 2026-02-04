import { Portfolio } from '../../domain/aggregates/Portfolio';
import { Currency } from '../../domain/value-objects/Currency';
import {
  PercentageChangeResult,
  AssetPercentageChange,
  CategoryPercentageChange,
  TimePeriod,
} from './types';

/**
 * Service for calculating percentage changes
 */
export interface PercentageChangeService {
  /**
   * Calculate percentage change per asset
   */
  calculateAssetPercentageChanges(
    portfolio: Portfolio,
    period: TimePeriod,
    baseCurrency: Currency
  ): Promise<AssetPercentageChange[]>;

  /**
   * Calculate percentage change per category
   */
  calculateCategoryPercentageChanges(
    portfolio: Portfolio,
    period: TimePeriod,
    baseCurrency: Currency
  ): Promise<CategoryPercentageChange[]>;

  /**
   * Calculate overall portfolio percentage change
   */
  calculatePortfolioPercentageChange(
    portfolio: Portfolio,
    period: TimePeriod,
    baseCurrency: Currency
  ): Promise<number>;
}
