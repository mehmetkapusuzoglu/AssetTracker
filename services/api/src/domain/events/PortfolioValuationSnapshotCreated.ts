import { DomainEvent } from './DomainEvent';
import { PortfolioId } from '../entities/PortfolioId';
import { ValuationSnapshotId } from '../entities/ValuationSnapshotId';
import { Money } from '../value-objects/Money';

/**
 * Domain event: Portfolio valuation snapshot was created
 */
export class PortfolioValuationSnapshotCreated implements DomainEvent {
  constructor(
    public readonly portfolioId: PortfolioId,
    public readonly snapshotId: ValuationSnapshotId,
    public readonly totalValue: Money,
    public readonly occurredAt: Date = new Date()
  ) {}
}
