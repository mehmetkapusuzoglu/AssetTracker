import { PortfolioId } from '../../../domain/entities/PortfolioId';
import { Currency } from '../../../domain/value-objects/Currency';
import { PortfolioValuation } from '../types';

/**
 * Cache interface for portfolio valuations
 */
export interface ValuationCache {
  /**
   * Get cached valuation
   */
  getValuation(
    portfolioId: PortfolioId,
    currency: Currency,
    timestamp: Date
  ): Promise<PortfolioValuation | null>;

  /**
   * Set valuation in cache
   */
  setValuation(
    portfolioId: PortfolioId,
    currency: Currency,
    valuation: PortfolioValuation,
    ttlSeconds: number
  ): Promise<void>;

  /**
   * Invalidate cached valuation
   */
  invalidateValuation(portfolioId: PortfolioId): Promise<void>;

  /**
   * Clear all cached valuations
   */
  clear(): Promise<void>;
}
