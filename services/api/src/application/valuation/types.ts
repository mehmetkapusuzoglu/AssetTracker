import { PortfolioId } from '../../domain/entities/PortfolioId';
import { AssetId } from '../../domain/entities/AssetId';
import { AssetIdentifier, AssetType } from '../../domain/value-objects/AssetIdentifier';
import { Money } from '../../domain/value-objects/Money';
import { Currency } from '../../domain/value-objects/Currency';
import { Price } from '../../domain/value-objects/Price';
import { Quantity } from '../../domain/value-objects/Quantity';

/**
 * Time period for calculations
 */
export enum TimePeriod {
  DAILY = 'daily',
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
  YEARLY = 'yearly',
  CUSTOM = 'custom',
}

/**
 * Portfolio valuation result
 */
export interface PortfolioValuation {
  portfolioId: PortfolioId;
  totalValue: Money;
  assetBreakdown: AssetValuationBreakdown[];
  categoryBreakdown: CategoryValuationBreakdown[];
  timestamp: Date;
  baseCurrency: Currency;
}

/**
 * Asset-level valuation breakdown
 */
export interface AssetValuationBreakdown {
  assetId: AssetId;
  identifier: AssetIdentifier;
  quantity: Quantity;
  price: Price;
  value: Money;
  percentageOfPortfolio: number;
}

/**
 * Category-level valuation breakdown
 */
export interface CategoryValuationBreakdown {
  category: AssetType;
  totalValue: Money;
  assetCount: number;
  percentageOfPortfolio: number;
  assets: AssetValuationBreakdown[];
}

/**
 * Gain calculation result
 */
export interface GainCalculation {
  portfolioId: PortfolioId;
  period: TimePeriod;
  startDate: Date;
  endDate: Date;
  startValue: Money;
  endValue: Money;
  absoluteGain: Money;
  percentageGain: number;
  baseCurrency: Currency;
}

/**
 * Asset percentage change
 */
export interface AssetPercentageChange {
  assetId: AssetId;
  identifier: AssetIdentifier;
  startValue: Money;
  endValue: Money;
  absoluteChange: Money;
  percentageChange: number;
}

/**
 * Category percentage change
 */
export interface CategoryPercentageChange {
  category: AssetType;
  startValue: Money;
  endValue: Money;
  absoluteChange: Money;
  percentageChange: number;
  assetCount: number;
}

/**
 * Percentage change result
 */
export interface PercentageChangeResult {
  portfolioId: PortfolioId;
  period: TimePeriod;
  startDate: Date;
  endDate: Date;
  overallPercentageChange: number;
  assetChanges: AssetPercentageChange[];
  categoryChanges: CategoryPercentageChange[];
  baseCurrency: Currency;
}

/**
 * Historical exchange rate
 */
export interface HistoricalExchangeRate {
  from: Currency;
  to: Currency;
  rate: number;
  date: Date;
}
