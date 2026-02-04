import { DomainError } from '../errors/DomainError';
import { Currency } from './Currency';

/**
 * Money value object - immutable monetary amount with currency
 */
export class Money {
  private constructor(
    public readonly amount: number,
    public readonly currency: Currency
  ) {
    if (amount < 0) {
      throw new DomainError('Money amount cannot be negative', 'NEGATIVE_AMOUNT');
    }
    if (!Number.isFinite(amount)) {
      throw new DomainError('Money amount must be a finite number', 'INVALID_AMOUNT');
    }
    if (!currency) {
      throw new DomainError('Currency is required', 'MISSING_CURRENCY');
    }
  }

  static create(amount: number, currency: Currency): Money {
    return new Money(amount, currency);
  }

  static zero(currency: Currency): Money {
    return new Money(0, currency);
  }

  add(other: Money): Money {
    this.ensureSameCurrency(other);
    return new Money(this.amount + other.amount, this.currency);
  }

  subtract(other: Money): Money {
    this.ensureSameCurrency(other);
    return new Money(this.amount - other.amount, this.currency);
  }

  multiply(factor: number): Money {
    if (factor < 0) {
      throw new DomainError('Multiplication factor cannot be negative', 'NEGATIVE_FACTOR');
    }
    return new Money(this.amount * factor, this.currency);
  }

  divide(divisor: number): Money {
    if (divisor === 0) {
      throw new DomainError('Cannot divide by zero', 'DIVISION_BY_ZERO');
    }
    return new Money(this.amount / divisor, this.currency);
  }

  convertTo(targetCurrency: Currency, exchangeRate: number): Money {
    if (exchangeRate <= 0) {
      throw new DomainError('Exchange rate must be positive', 'INVALID_EXCHANGE_RATE');
    }
    return new Money(this.amount * exchangeRate, targetCurrency);
  }

  equals(other: Money): boolean {
    return this.amount === other.amount && this.currency.equals(other.currency);
  }

  isZero(): boolean {
    return this.amount === 0;
  }

  isGreaterThan(other: Money): boolean {
    this.ensureSameCurrency(other);
    return this.amount > other.amount;
  }

  isLessThan(other: Money): boolean {
    this.ensureSameCurrency(other);
    return this.amount < other.amount;
  }

  private ensureSameCurrency(other: Money): void {
    if (!this.currency.equals(other.currency)) {
      throw new DomainError(
        `Cannot operate on different currencies: ${this.currency.code} and ${other.currency.code}`,
        'CURRENCY_MISMATCH'
      );
    }
  }

  toString(): string {
    return `${this.currency.code} ${this.amount.toFixed(2)}`;
  }
}
