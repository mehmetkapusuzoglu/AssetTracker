import { Request, Response } from 'express';
import { AltinkaynakExchangeRateProvider } from '../../../infrastructure/exchange-rates/AltinkaynakExchangeRateProvider';
import { Currency } from '../../../domain/value-objects/Currency';

export class ExchangeRateController {
  private exchangeRateProvider: AltinkaynakExchangeRateProvider;

  constructor() {
    this.exchangeRateProvider = new AltinkaynakExchangeRateProvider();
  }

  /**
   * Get exchange rate between two currencies
   */
  async getRate(req: Request, res: Response) {
    try {
      const { from, to } = req.query;

      if (!from || !to) {
        return res.status(400).json({
          error: 'Missing required parameters: from and to',
        });
      }

      const fromCurrency = Currency.create(from as string);
      const toCurrency = Currency.create(to as string);

      const rate = await this.exchangeRateProvider.getRate(fromCurrency, toCurrency);

      res.json({
        from: fromCurrency.code,
        to: toCurrency.code,
        rate,
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      console.error('Exchange rate controller error:', error);
      res.status(500).json({
        error: 'Failed to fetch exchange rate',
        message: error.message,
      });
    }
  }

  /**
   * Get all exchange rates for a base currency
   */
  async getAllRates(req: Request, res: Response) {
    try {
      const { base } = req.query;
      const baseCurrency = Currency.create((base as string) || 'TRY');

      const rates = await this.exchangeRateProvider.getAllRates(baseCurrency);

      // Convert Map to object for JSON response
      const ratesObject: Record<string, number> = {};
      rates.forEach((value, key) => {
        ratesObject[key] = value;
      });

      res.json({
        base: baseCurrency.code,
        rates: ratesObject,
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      console.error('Exchange rate controller error:', error);
      res.status(500).json({
        error: 'Failed to fetch exchange rates',
        message: error.message,
      });
    }
  }
}
