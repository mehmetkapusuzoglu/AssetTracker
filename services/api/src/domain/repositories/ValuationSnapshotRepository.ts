import { ValuationSnapshot } from '../entities/ValuationSnapshot';
import { ValuationSnapshotId } from '../entities/ValuationSnapshotId';
import { PortfolioId } from '../entities/PortfolioId';
import { DateRange } from '../value-objects/DateRange';

/**
 * Valuation Snapshot Repository Interface
 * Defines data access operations for ValuationSnapshot
 */
export interface ValuationSnapshotRepository {
  findById(id: ValuationSnapshotId): Promise<ValuationSnapshot | null>;
  findByPortfolio(portfolioId: PortfolioId): Promise<ValuationSnapshot[]>;
  findByPortfolioAndDateRange(
    portfolioId: PortfolioId,
    dateRange: DateRange
  ): Promise<ValuationSnapshot[]>;
  save(snapshot: ValuationSnapshot): Promise<void>;
  delete(id: ValuationSnapshotId): Promise<void>;
}
