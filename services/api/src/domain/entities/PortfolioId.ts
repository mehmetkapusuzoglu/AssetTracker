import { randomUUID } from 'crypto';

/**
 * Portfolio ID value object
 */
export class PortfolioId {
  private constructor(public readonly value: string) {
    if (!value || value.trim().length === 0) {
      throw new Error('Portfolio ID cannot be empty');
    }
  }

  static create(value: string): PortfolioId {
    return new PortfolioId(value);
  }

  static generate(): PortfolioId {
    return new PortfolioId(randomUUID());
  }

  equals(other: PortfolioId): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
