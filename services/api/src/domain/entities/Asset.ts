import { AssetId } from './AssetId';
import { AssetIdentifier, AssetType } from '../value-objects/AssetIdentifier';
import { Quantity } from '../value-objects/Quantity';
import { Money } from '../value-objects/Money';
import { Price } from '../value-objects/Price';
import { DomainError } from '../errors/DomainError';

/**
 * Asset entity - represents a user's holding of a specific asset
 * Rich domain model with behavior, not just data
 */
export class Asset {
  private constructor(
    public readonly id: AssetId,
    private identifier: AssetIdentifier,
    private quantity: Quantity,
    private purchasePrice: Money | null,
    private purchaseDate: Date | null,
    private currentPrice: Price | null,
    private createdAt: Date,
    private updatedAt: Date
  ) {}

  static create(
    id: AssetId,
    identifier: AssetIdentifier,
    quantity: Quantity,
    purchasePrice: Money | null = null,
    purchaseDate: Date | null = null
  ): Asset {
    const now = new Date();
    return new Asset(
      id,
      identifier,
      quantity,
      purchasePrice,
      purchaseDate,
      null, // currentPrice
      now,
      now
    );
  }

  /**
   * Add quantity to asset
   */
  addQuantity(amount: Quantity): void {
    this.quantity = this.quantity.add(amount);
    this.updatedAt = new Date();
  }

  /**
   * Remove quantity from asset
   */
  removeQuantity(amount: Quantity): void {
    if (amount.value > this.quantity.value) {
      throw new DomainError(
        `Cannot remove ${amount.value} from asset with quantity ${this.quantity.value}`,
        'INSUFFICIENT_QUANTITY'
      );
    }
    this.quantity = this.quantity.subtract(amount);
    this.updatedAt = new Date();
  }

  /**
   * Update the current market price
   */
  updatePrice(price: Price): void {
    // Validate price currency matches purchase price if exists
    if (this.purchasePrice && !price.value.currency.equals(this.purchasePrice.currency)) {
      // Allow different currencies, but log or handle appropriately
      // In a real system, you might want to convert or store both
    }
    this.currentPrice = price;
    this.updatedAt = new Date();
  }

  /**
   * Calculate current value of the asset
   */
  calculateCurrentValue(): Money | null {
    if (!this.currentPrice || this.quantity.isZero()) {
      return null;
    }
    return this.currentPrice.value.multiply(this.quantity.value);
  }

  /**
   * Calculate unrealized gain/loss
   */
  calculateUnrealizedGainLoss(): Money | null {
    if (!this.purchasePrice || !this.currentPrice || this.quantity.isZero()) {
      return null;
    }

    // Ensure same currency for comparison
    if (!this.purchasePrice.currency.equals(this.currentPrice.value.currency)) {
      // In a real system, you'd convert currencies here
      return null;
    }

    const purchaseValue = this.purchasePrice.multiply(this.quantity.value);
    const currentValue = this.currentPrice.value.multiply(this.quantity.value);

    return currentValue.subtract(purchaseValue);
  }

  /**
   * Calculate return percentage
   */
  calculateReturnPercentage(): number | null {
    if (!this.purchasePrice || !this.currentPrice) {
      return null;
    }

    const gainLoss = this.calculateUnrealizedGainLoss();
    if (!gainLoss) {
      return null;
    }

    const purchaseValue = this.purchasePrice.multiply(this.quantity.value);
    if (purchaseValue.amount === 0) {
      return null;
    }

    return (gainLoss.amount / purchaseValue.amount) * 100;
  }

  /**
   * Check if current price is stale
   */
  isPriceStale(maxAgeMinutes: number = 5): boolean {
    return this.currentPrice?.isStale(maxAgeMinutes) ?? true;
  }

  /**
   * Get days since purchase
   */
  getDaysSincePurchase(): number | null {
    if (!this.purchaseDate) {
      return null;
    }
    const msPerDay = 24 * 60 * 60 * 1000;
    return Math.floor((Date.now() - this.purchaseDate.getTime()) / msPerDay);
  }

  // Getters
  getQuantity(): Quantity {
    return this.quantity;
  }

  getIdentifier(): AssetIdentifier {
    return this.identifier;
  }

  getCurrentPrice(): Price | null {
    return this.currentPrice;
  }

  getPurchasePrice(): Money | null {
    return this.purchasePrice;
  }

  getPurchaseDate(): Date | null {
    return this.purchaseDate;
  }

  getCreatedAt(): Date {
    return this.createdAt;
  }

  getUpdatedAt(): Date {
    return this.updatedAt;
  }
}
