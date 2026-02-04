import { Portfolio } from '../aggregates/Portfolio';
import { Currency } from '../value-objects/Currency';
import { Money } from '../value-objects/Money';
import { ValuationSnapshot } from '../entities/ValuationSnapshot';
import { ExchangeRateProvider } from './ExchangeRateProvider';

/**
 * Valuation Service
 * Domain service for calculating portfolio valuations
 */
export class ValuationService {
  constructor(private exchangeRateProvider: ExchangeRateProvider) {}

  async calculatePortfolioValue(
    portfolio: Portfolio,
    targetCurrency: Currency
  ): Promise<Money> {
    const exchangeRates = await this.exchangeRateProvider.getAllRates(
      portfolio.getBaseCurrency()
    );

    return portfolio.calculateTotalValue(targetCurrency, exchangeRates);
  }

  async createValuationSnapshot(
    portfolio: Portfolio
  ): Promise<ValuationSnapshot> {
    const exchangeRates = await this.exchangeRateProvider.getAllRates(
      portfolio.getBaseCurrency()
    );

    return portfolio.createValuationSnapshot(exchangeRates);
  }
}
