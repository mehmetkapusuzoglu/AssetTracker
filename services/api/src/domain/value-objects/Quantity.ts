import { DomainError } from '../errors/DomainError';

/**
 * Quantity value object - immutable non-negative quantity
 */
export class Quantity {
  private constructor(public readonly value: number) {
    if (value < 0) {
      throw new DomainError('Quantity cannot be negative', 'NEGATIVE_QUANTITY');
    }
    if (!Number.isFinite(value)) {
      throw new DomainError('Quantity must be a finite number', 'INVALID_QUANTITY');
    }
  }

  static create(value: number): Quantity {
    return new Quantity(value);
  }

  static zero(): Quantity {
    return new Quantity(0);
  }

  add(other: Quantity): Quantity {
    return new Quantity(this.value + other.value);
  }

  subtract(other: Quantity): Quantity {
    if (other.value > this.value) {
      throw new DomainError(
        `Cannot subtract ${other.value} from ${this.value}`,
        'INSUFFICIENT_QUANTITY'
      );
    }
    return new Quantity(this.value - other.value);
  }

  multiply(factor: number): Quantity {
    if (factor < 0) {
      throw new DomainError('Multiplication factor cannot be negative', 'NEGATIVE_FACTOR');
    }
    return new Quantity(this.value * factor);
  }

  divide(divisor: number): Quantity {
    if (divisor === 0) {
      throw new DomainError('Cannot divide by zero', 'DIVISION_BY_ZERO');
    }
    return new Quantity(this.value / divisor);
  }

  equals(other: Quantity): boolean {
    return this.value === other.value;
  }

  isZero(): boolean {
    return this.value === 0;
  }

  isGreaterThan(other: Quantity): boolean {
    return this.value > other.value;
  }

  isLessThan(other: Quantity): boolean {
    return this.value < other.value;
  }

  toString(): string {
    return this.value.toString();
  }
}
