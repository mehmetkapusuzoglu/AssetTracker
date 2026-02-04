import { Portfolio } from '../../domain/aggregates/Portfolio';
import { Currency } from '../../domain/value-objects/Currency';
import { PortfolioValuation, GainCalculation, PercentageChangeResult, TimePeriod } from './types';
import { PriceProviderFactory } from './providers/PriceProviderFactory';
import { ExchangeRateService } from './providers/ExchangeRateService';
import { PriceCache } from './cache/PriceCache';
import { ValuationCache } from './cache/ValuationCache';
import { CircuitBreaker } from './resilience/CircuitBreaker';
import { RetryPolicy } from './resilience/RetryPolicy';
import { FallbackHandler } from './resilience/FallbackHandler';

/**
 * Main valuation engine interface
 */
export interface ValuationEngine {
  /**
   * Calculate current portfolio value
   */
  calculatePortfolioValue(
    portfolio: Portfolio,
    baseCurrency: Currency,
    timestamp?: Date
  ): Promise<PortfolioValuation>;

  /**
   * Calculate gains over a time period
   */
  calculateGains(
    portfolio: Portfolio,
    period: TimePeriod,
    baseCurrency: Currency
  ): Promise<GainCalculation>;

  /**
   * Calculate percentage changes
   */
  calculatePercentageChanges(
    portfolio: Portfolio,
    period: TimePeriod,
    baseCurrency: Currency
  ): Promise<PercentageChangeResult>;

  /**
   * Batch calculate multiple portfolios
   */
  batchCalculate(
    portfolios: Portfolio[],
    baseCurrency: Currency
  ): Promise<PortfolioValuation[]>;
}
