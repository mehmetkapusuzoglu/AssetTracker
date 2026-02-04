import { AssetIdentifier } from '../../../domain/value-objects/AssetIdentifier';
import { Price } from '../../../domain/value-objects/Price';
import { Currency } from '../../../domain/value-objects/Currency';

/**
 * Fallback handler for when primary providers fail
 */
export interface FallbackHandler {
  /**
   * Get fallback price when primary provider fails
   */
  getFallbackPrice(
    identifier: AssetIdentifier,
    timestamp?: Date
  ): Promise<Price | null>;

  /**
   * Get fallback exchange rate
   */
  getFallbackExchangeRate(
    from: Currency,
    to: Currency,
    date?: Date
  ): Promise<number | null>;

  /**
   * Check if fallback is available
   */
  isFallbackAvailable(identifier: AssetIdentifier): Promise<boolean>;
}
