import { PortfolioId } from '../entities/PortfolioId';
import { UserId } from '../entities/UserId';
import { AssetId } from '../entities/AssetId';
import { Asset } from '../entities/Asset';
import { ValuationSnapshot } from '../entities/ValuationSnapshot';
import { AssetValuation } from '../entities/AssetValuation';
import { Currency } from '../value-objects/Currency';
import { Money } from '../value-objects/Money';
import { Price } from '../value-objects/Price';
import { AssetIdentifier } from '../value-objects/AssetIdentifier';
import { DateRange } from '../value-objects/DateRange';
import { DomainError } from '../errors/DomainError';

/**
 * Portfolio Aggregate Root
 * Manages a collection of assets and their valuations
 */
export class Portfolio {
  private assets: Map<AssetId, Asset> = new Map();
  private valuationHistory: ValuationSnapshot[] = [];

  private constructor(
    public readonly id: PortfolioId,
    private name: string,
    private baseCurrency: Currency,
    private ownerId: UserId,
    private createdAt: Date,
    private updatedAt: Date
  ) {
    if (!name || name.trim().length === 0) {
      throw new DomainError('Portfolio name is required', 'MISSING_NAME');
    }
    if (name.length > 100) {
      throw new DomainError('Portfolio name cannot exceed 100 characters', 'NAME_TOO_LONG');
    }
  }

  static create(
    id: PortfolioId,
    name: string,
    baseCurrency: Currency,
    ownerId: UserId
  ): Portfolio {
    const now = new Date();
    return new Portfolio(id, name, baseCurrency, ownerId, now, now);
  }

  /**
   * Add asset to portfolio
   */
  addAsset(asset: Asset): void {
    if (this.assets.has(asset.id)) {
      throw new DomainError('Asset already exists in portfolio', 'ASSET_EXISTS');
    }
    this.assets.set(asset.id, asset);
    this.updatedAt = new Date();
  }

  /**
   * Remove asset from portfolio
   */
  removeAsset(assetId: AssetId): void {
    if (!this.assets.has(assetId)) {
      throw new DomainError('Asset not found in portfolio', 'ASSET_NOT_FOUND');
    }
    this.assets.delete(assetId);
    this.updatedAt = new Date();
  }

  /**
   * Get asset by ID
   */
  getAsset(assetId: AssetId): Asset | null {
    return this.assets.get(assetId) ?? null;
  }

  /**
   * Update asset price
   */
  updateAssetPrice(assetId: AssetId, price: Price): void {
    const asset = this.assets.get(assetId);
    if (!asset) {
      throw new DomainError('Asset not found in portfolio', 'ASSET_NOT_FOUND');
    }
    asset.updatePrice(price);
    this.updatedAt = new Date();
  }

  /**
   * Calculate total portfolio value in target currency
   */
  calculateTotalValue(
    targetCurrency: Currency,
    exchangeRates: Map<string, number>
  ): Money {
    let total = Money.zero(targetCurrency);

    for (const asset of this.assets.values()) {
      const assetValue = asset.calculateCurrentValue();
      if (!assetValue) {
        continue;
      }

      // Convert to target currency if needed
      if (assetValue.currency.equals(targetCurrency)) {
        total = total.add(assetValue);
      } else {
        const rateKey = `${assetValue.currency.code}_${targetCurrency.code}`;
        const rate = exchangeRates.get(rateKey);
        if (!rate) {
          throw new DomainError(
            `Exchange rate not found: ${assetValue.currency.code} to ${targetCurrency.code}`,
            'EXCHANGE_RATE_NOT_FOUND'
          );
        }
        const converted = assetValue.convertTo(targetCurrency, rate);
        total = total.add(converted);
      }
    }

    return total;
  }

  /**
   * Create valuation snapshot
   */
  createValuationSnapshot(
    exchangeRates: Map<string, number>
  ): ValuationSnapshot {
    const totalValue = this.calculateTotalValue(this.baseCurrency, exchangeRates);
    const snapshot = ValuationSnapshot.create(
      this.id,
      totalValue,
      new Date(),
      this.getAssetBreakdown(exchangeRates)
    );

    this.valuationHistory.push(snapshot);
    this.updatedAt = new Date();

    return snapshot;
  }

  /**
   * Get asset breakdown for valuation
   */
  private getAssetBreakdown(
    exchangeRates: Map<string, number>
  ): AssetValuation[] {
    const breakdown: AssetValuation[] = [];

    for (const asset of this.assets.values()) {
      const value = asset.calculateCurrentValue();
      if (!value) {
        continue;
      }

      let convertedValue = value;
      if (!value.currency.equals(this.baseCurrency)) {
        const rateKey = `${value.currency.code}_${this.baseCurrency.code}`;
        const rate = exchangeRates.get(rateKey);
        if (rate) {
          convertedValue = value.convertTo(this.baseCurrency, rate);
        }
      }

      breakdown.push(
        AssetValuation.create(
          asset.id,
          asset.getIdentifier(),
          asset.getQuantity(),
          convertedValue
        )
      );
    }

    return breakdown;
  }

  /**
   * Get valuation history
   */
  getValuationHistory(dateRange?: DateRange): ValuationSnapshot[] {
    if (!dateRange) {
      return [...this.valuationHistory];
    }

    return this.valuationHistory.filter((snapshot) =>
      dateRange.contains(snapshot.timestamp)
    );
  }

  /**
   * Get all assets
   */
  getAllAssets(): Asset[] {
    return Array.from(this.assets.values());
  }

  /**
   * Find assets by identifier
   */
  findAssetsByIdentifier(identifier: AssetIdentifier): Asset[] {
    return Array.from(this.assets.values()).filter((asset) =>
      asset.getIdentifier().equals(identifier)
    );
  }

  /**
   * Get asset count
   */
  getAssetCount(): number {
    return this.assets.size;
  }

  /**
   * Check if portfolio is empty
   */
  isEmpty(): boolean {
    return this.assets.size === 0;
  }

  // Getters
  getName(): string {
    return this.name;
  }

  getBaseCurrency(): Currency {
    return this.baseCurrency;
  }

  getOwnerId(): UserId {
    return this.ownerId;
  }

  getCreatedAt(): Date {
    return this.createdAt;
  }

  getUpdatedAt(): Date {
    return this.updatedAt;
  }
}
