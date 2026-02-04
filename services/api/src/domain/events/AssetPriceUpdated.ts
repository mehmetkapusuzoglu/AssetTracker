import { DomainEvent } from './DomainEvent';
import { AssetId } from '../entities/AssetId';
import { PortfolioId } from '../entities/PortfolioId';
import { Price } from '../value-objects/Price';

/**
 * Domain event: Asset price was updated
 */
export class AssetPriceUpdated implements DomainEvent {
  constructor(
    public readonly assetId: AssetId,
    public readonly portfolioId: PortfolioId,
    public readonly oldPrice: Price | null,
    public readonly newPrice: Price,
    public readonly occurredAt: Date = new Date()
  ) {}
}
