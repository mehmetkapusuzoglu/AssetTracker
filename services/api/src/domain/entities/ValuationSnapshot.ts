import { ValuationSnapshotId } from './ValuationSnapshotId';
import { PortfolioId } from './PortfolioId';
import { Money } from '../value-objects/Money';
import { AssetValuation } from './AssetValuation';
import { DomainError } from '../errors/DomainError';

/**
 * ValuationSnapshot entity - represents a point-in-time snapshot of portfolio valuation
 */
export class ValuationSnapshot {
  private constructor(
    public readonly id: ValuationSnapshotId,
    public readonly portfolioId: PortfolioId,
    public readonly totalValue: Money,
    public readonly timestamp: Date,
    public readonly assetBreakdown: AssetValuation[]
  ) {}

  static create(
    portfolioId: PortfolioId,
    totalValue: Money,
    timestamp: Date,
    assetBreakdown: AssetValuation[]
  ): ValuationSnapshot {
    return new ValuationSnapshot(
      ValuationSnapshotId.generate(),
      portfolioId,
      totalValue,
      timestamp,
      assetBreakdown
    );
  }

  /**
   * Calculate change from previous snapshot
   */
  calculateChange(previous: ValuationSnapshot): Money {
    if (!previous.totalValue.currency.equals(this.totalValue.currency)) {
      throw new DomainError(
        'Cannot compare valuations in different currencies',
        'CURRENCY_MISMATCH'
      );
    }
    return this.totalValue.subtract(previous.totalValue);
  }

  /**
   * Calculate percentage change from previous snapshot
   */
  calculatePercentageChange(previous: ValuationSnapshot): number {
    const change = this.calculateChange(previous);
    if (previous.totalValue.amount === 0) {
      return 0;
    }
    return (change.amount / previous.totalValue.amount) * 100;
  }

  /**
   * Get total number of assets in snapshot
   */
  getAssetCount(): number {
    return this.assetBreakdown.length;
  }
}
