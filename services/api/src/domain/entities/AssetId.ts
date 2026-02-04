import { randomUUID } from 'crypto';

/**
 * Asset ID value object
 */
export class AssetId {
  private constructor(public readonly value: string) {
    if (!value || value.trim().length === 0) {
      throw new Error('Asset ID cannot be empty');
    }
  }

  static create(value: string): AssetId {
    return new AssetId(value);
  }

  static generate(): AssetId {
    return new AssetId(randomUUID());
  }

  equals(other: AssetId): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
