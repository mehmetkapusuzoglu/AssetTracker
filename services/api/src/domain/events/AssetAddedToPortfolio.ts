import { DomainEvent } from './DomainEvent';
import { PortfolioId } from '../entities/PortfolioId';
import { AssetId } from '../entities/AssetId';
import { AssetIdentifier } from '../value-objects/AssetIdentifier';

/**
 * Domain event: Asset was added to portfolio
 */
export class AssetAddedToPortfolio implements DomainEvent {
  constructor(
    public readonly portfolioId: PortfolioId,
    public readonly assetId: AssetId,
    public readonly identifier: AssetIdentifier,
    public readonly occurredAt: Date = new Date()
  ) {}
}
