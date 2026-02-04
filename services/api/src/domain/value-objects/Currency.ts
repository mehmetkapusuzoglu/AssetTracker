import { DomainError } from '../errors/DomainError';

/**
 * Currency value object (ISO 4217)
 */
export class Currency {
  private static readonly VALID_CURRENCIES = new Set([
    'USD', 'EUR', 'GBP', 'JPY', 'CHF', 'CAD', 'AUD', 'NZD', 'TRY',
  ]);

  private constructor(public readonly code: string) {
    if (!Currency.VALID_CURRENCIES.has(code)) {
      throw new DomainError(`Invalid currency code: ${code}`, 'INVALID_CURRENCY');
    }
  }

  static create(code: string): Currency {
    return new Currency(code.toUpperCase());
  }

  equals(other: Currency): boolean {
    return this.code === other.code;
  }

  toString(): string {
    return this.code;
  }
}
