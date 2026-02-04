import { randomUUID } from 'crypto';

/**
 * Market Price ID value object
 */
export class MarketPriceId {
  private constructor(public readonly value: string) {
    if (!value || value.trim().length === 0) {
      throw new Error('Market Price ID cannot be empty');
    }
  }

  static create(value: string): MarketPriceId {
    return new MarketPriceId(value);
  }

  static generate(): MarketPriceId {
    return new MarketPriceId(randomUUID());
  }

  equals(other: MarketPriceId): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
