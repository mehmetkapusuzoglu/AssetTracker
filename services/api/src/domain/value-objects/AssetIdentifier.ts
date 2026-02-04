import { DomainError } from '../errors/DomainError';

/**
 * Asset type enumeration
 */
export enum AssetType {
  CURRENCY = 'currency',
  CASH = 'cash',
  GOLD = 'gold',
  SILVER = 'silver',
  STOCK = 'stock',
  INDEX = 'index',
}

/**
 * AssetIdentifier value object - uniquely identifies an asset
 */
export class AssetIdentifier {
  private constructor(
    public readonly type: AssetType,
    public readonly symbol: string
  ) {
    if (!symbol || symbol.trim().length === 0) {
      throw new DomainError('Asset symbol is required', 'MISSING_SYMBOL');
    }
    if (symbol.length > 20) {
      throw new DomainError('Asset symbol cannot exceed 20 characters', 'SYMBOL_TOO_LONG');
    }
  }

  static create(type: AssetType, symbol: string): AssetIdentifier {
    return new AssetIdentifier(type, symbol.toUpperCase().trim());
  }

  equals(other: AssetIdentifier): boolean {
    return this.type === other.type && this.symbol === other.symbol;
  }

  toString(): string {
    return `${this.type}:${this.symbol}`;
  }
}
