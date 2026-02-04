import { Currency } from '../value-objects/Currency';

/**
 * Exchange Rate Provider Interface
 * Provides exchange rates between currencies
 */
export interface ExchangeRateProvider {
  getRate(from: Currency, to: Currency): Promise<number>;
  getAllRates(baseCurrency: Currency): Promise<Map<string, number>>;
}
