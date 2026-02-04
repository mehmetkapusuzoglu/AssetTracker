import { Asset } from '../../domain/entities/Asset';
import { Money } from '../../domain/value-objects/Money';
import { Currency } from '../../domain/value-objects/Currency';
import { AssetIdentifier } from '../../domain/value-objects/AssetIdentifier';
import { Price } from '../../domain/value-objects/Price';
import {
  AssetValuationBreakdown,
  CategoryValuationBreakdown,
} from './types';

/**
 * Service for calculating portfolio valuations
 */
export interface PortfolioValuationService {
  /**
   * Calculate total portfolio value
   */
  calculateTotalValue(
    assets: Asset[],
    baseCurrency: Currency,
    prices: Map<AssetIdentifier, Price>,
    exchangeRates: Map<string, number>
  ): Money;

  /**
   * Calculate value breakdown by asset
   */
  calculateAssetBreakdown(
    assets: Asset[],
    baseCurrency: Currency,
    prices: Map<AssetIdentifier, Price>,
    exchangeRates: Map<string, number>
  ): AssetValuationBreakdown[];

  /**
   * Calculate value breakdown by category
   */
  calculateCategoryBreakdown(
    assets: Asset[],
    baseCurrency: Currency,
    prices: Map<AssetIdentifier, Price>,
    exchangeRates: Map<string, number>
  ): CategoryValuationBreakdown[];
}
