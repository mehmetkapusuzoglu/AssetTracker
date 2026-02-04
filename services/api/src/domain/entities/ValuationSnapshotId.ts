import { randomUUID } from 'crypto';

/**
 * Valuation Snapshot ID value object
 */
export class ValuationSnapshotId {
  private constructor(public readonly value: string) {
    if (!value || value.trim().length === 0) {
      throw new Error('Valuation Snapshot ID cannot be empty');
    }
  }

  static create(value: string): ValuationSnapshotId {
    return new ValuationSnapshotId(value);
  }

  static generate(): ValuationSnapshotId {
    return new ValuationSnapshotId(randomUUID());
  }

  equals(other: ValuationSnapshotId): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
