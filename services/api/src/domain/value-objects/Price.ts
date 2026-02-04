import { DomainError } from '../errors/DomainError';
import { Money } from './Money';

/**
 * Price value object - immutable price with timestamp
 */
export class Price {
  private constructor(
    public readonly value: Money,
    public readonly timestamp: Date
  ) {
    if (!timestamp || !(timestamp instanceof Date) || isNaN(timestamp.getTime())) {
      throw new DomainError('Price timestamp must be a valid date', 'INVALID_TIMESTAMP');
    }
    if (timestamp > new Date()) {
      throw new DomainError('Price timestamp cannot be in the future', 'FUTURE_TIMESTAMP');
    }
  }

  static create(value: Money, timestamp: Date): Price {
    return new Price(value, timestamp);
  }

  static createNow(value: Money): Price {
    return new Price(value, new Date());
  }

  isStale(maxAgeMinutes: number = 5): boolean {
    const ageMs = Date.now() - this.timestamp.getTime();
    const maxAgeMs = maxAgeMinutes * 60 * 1000;
    return ageMs > maxAgeMs;
  }

  getAgeMinutes(): number {
    const ageMs = Date.now() - this.timestamp.getTime();
    return Math.floor(ageMs / (60 * 1000));
  }

  equals(other: Price): boolean {
    return (
      this.value.equals(other.value) &&
      this.timestamp.getTime() === other.timestamp.getTime()
    );
  }

  isNewerThan(other: Price): boolean {
    return this.timestamp > other.timestamp;
  }

  isOlderThan(other: Price): boolean {
    return this.timestamp < other.timestamp;
  }

  toString(): string {
    return `${this.value.toString()} @ ${this.timestamp.toISOString()}`;
  }
}
