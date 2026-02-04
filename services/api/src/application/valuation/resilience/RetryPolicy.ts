/**
 * Retry policy configuration
 */
export interface RetryOptions {
  maxRetries?: number; // Default: 3
  initialDelayMs?: number; // Default: 1000
  maxDelayMs?: number; // Default: 10000
  backoffMultiplier?: number; // Default: 2
  retryableErrors?: Error[]; // Errors that should trigger retry
}

/**
 * Default retry options
 */
export const DEFAULT_RETRY_OPTIONS: Required<RetryOptions> = {
  maxRetries: 3,
  initialDelayMs: 1000,
  maxDelayMs: 10000,
  backoffMultiplier: 2,
  retryableErrors: [],
};

/**
 * Retry policy interface
 */
export interface RetryPolicy {
  /**
   * Execute operation with retry logic
   */
  execute<T>(operation: () => Promise<T>, options?: RetryOptions): Promise<T>;

  /**
   * Check if error is retryable
   */
  isRetryableError(error: Error, options?: RetryOptions): boolean;
}

/**
 * Exponential backoff delay calculator
 */
export class ExponentialBackoff {
  static calculateDelay(
    attempt: number,
    initialDelay: number,
    maxDelay: number,
    multiplier: number
  ): number {
    const delay = initialDelay * Math.pow(multiplier, attempt);
    return Math.min(delay, maxDelay);
  }
}
