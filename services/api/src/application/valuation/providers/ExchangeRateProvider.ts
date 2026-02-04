import { Currency } from '../../../domain/value-objects/Currency';
import { DateRange } from '../../../domain/value-objects/DateRange';
import { HistoricalExchangeRate } from '../types';

/**
 * Interface for exchange rate providers
 */
export interface ExchangeRateProvider {
  /**
   * Get exchange rate between two currencies
   */
  getRate(from: Currency, to: Currency, date?: Date): Promise<number>;

  /**
   * Get all exchange rates for a base currency
   */
  getAllRates(baseCurrency: Currency, date?: Date): Promise<Map<string, number>>;

  /**
   * Get historical exchange rates
   */
  getHistoricalRates(
    from: Currency,
    to: Currency,
    dateRange: DateRange
  ): Promise<HistoricalExchangeRate[]>;

  /**
   * Get provider name
   */
  getName(): string;

  /**
   * Check if provider is available
   */
  isAvailable(): Promise<boolean>;
}
