import { DomainError } from '../errors/DomainError';

/**
 * DateRange value object - represents a time period
 */
export class DateRange {
  private constructor(
    public readonly start: Date,
    public readonly end: Date
  ) {
    if (!(start instanceof Date) || isNaN(start.getTime())) {
      throw new DomainError('Start date must be a valid date', 'INVALID_START_DATE');
    }
    if (!(end instanceof Date) || isNaN(end.getTime())) {
      throw new DomainError('End date must be a valid date', 'INVALID_END_DATE');
    }
    if (start >= end) {
      throw new DomainError('Start date must be before end date', 'INVALID_DATE_RANGE');
    }
  }

  static create(start: Date, end: Date): DateRange {
    return new DateRange(start, end);
  }

  contains(date: Date): boolean {
    return date >= this.start && date <= this.end;
  }

  overlaps(other: DateRange): boolean {
    return this.start <= other.end && this.end >= other.start;
  }

  days(): number {
    const msPerDay = 24 * 60 * 60 * 1000;
    return Math.ceil((this.end.getTime() - this.start.getTime()) / msPerDay);
  }

  months(): number {
    const yearDiff = this.end.getFullYear() - this.start.getFullYear();
    const monthDiff = this.end.getMonth() - this.start.getMonth();
    return yearDiff * 12 + monthDiff;
  }

  toString(): string {
    return `${this.start.toISOString()} to ${this.end.toISOString()}`;
  }
}
