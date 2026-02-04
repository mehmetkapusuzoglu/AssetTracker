import { MarketPriceId } from './MarketPriceId';
import { AssetIdentifier } from '../value-objects/AssetIdentifier';
import { Price } from '../value-objects/Price';
import { DomainError } from '../errors/DomainError';

/**
 * MarketPrice entity - represents a market price for an asset
 */
export class MarketPrice {
  private constructor(
    public readonly id: MarketPriceId,
    private identifier: AssetIdentifier,
    private price: Price,
    private source: string,
    private createdAt: Date
  ) {
    if (!source || source.trim().length === 0) {
      throw new DomainError('Price source is required', 'MISSING_SOURCE');
    }
  }

  static create(
    id: MarketPriceId,
    identifier: AssetIdentifier,
    price: Price,
    source: string
  ): MarketPrice {
    return new MarketPrice(id, identifier, price, source, new Date());
  }

  /**
   * Update price (only if new price is newer)
   */
  update(newPrice: Price): void {
    if (newPrice.timestamp < this.price.timestamp) {
      throw new DomainError(
        'Cannot update to older price',
        'OLDER_PRICE'
      );
    }
    this.price = newPrice;
  }

  /**
   * Check if price is current
   */
  isCurrent(maxAgeMinutes: number = 5): boolean {
    return !this.price.isStale(maxAgeMinutes);
  }

  getPrice(): Price {
    return this.price;
  }

  getIdentifier(): AssetIdentifier {
    return this.identifier;
  }

  getSource(): string {
    return this.source;
  }

  getCreatedAt(): Date {
    return this.createdAt;
  }
}
