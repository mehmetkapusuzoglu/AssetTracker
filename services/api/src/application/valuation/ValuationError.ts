/**
 * Custom error for valuation operations
 */
export class ValuationError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly context?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'ValuationError';
    Object.setPrototypeOf(this, ValuationError.prototype);
  }
}

/**
 * Error codes
 */
export enum ValuationErrorCode {
  PRICE_UNAVAILABLE = 'PRICE_UNAVAILABLE',
  EXCHANGE_RATE_UNAVAILABLE = 'EXCHANGE_RATE_UNAVAILABLE',
  PROVIDER_FAILURE = 'PROVIDER_FAILURE',
  CALCULATION_ERROR = 'CALCULATION_ERROR',
  CACHE_ERROR = 'CACHE_ERROR',
  INVALID_INPUT = 'INVALID_INPUT',
}
