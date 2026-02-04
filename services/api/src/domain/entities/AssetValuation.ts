import { AssetId } from './AssetId';
import { AssetIdentifier } from '../value-objects/AssetIdentifier';
import { Quantity } from '../value-objects/Quantity';
import { Money } from '../value-objects/Money';

/**
 * AssetValuation value object - represents the valuation of a single asset in a snapshot
 */
export class AssetValuation {
  private constructor(
    public readonly assetId: AssetId,
    public readonly identifier: AssetIdentifier,
    public readonly quantity: Quantity,
    public readonly value: Money
  ) {}

  static create(
    assetId: AssetId,
    identifier: AssetIdentifier,
    quantity: Quantity,
    value: Money
  ): AssetValuation {
    return new AssetValuation(assetId, identifier, quantity, value);
  }

  equals(other: AssetValuation): boolean {
    return (
      this.assetId.equals(other.assetId) &&
      this.identifier.equals(other.identifier) &&
      this.quantity.equals(other.quantity) &&
      this.value.equals(other.value)
    );
  }
}
