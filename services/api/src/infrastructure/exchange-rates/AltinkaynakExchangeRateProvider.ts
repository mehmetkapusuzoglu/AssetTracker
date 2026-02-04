import axios from 'axios';
import { ExchangeRateProvider } from '../../../application/valuation/providers/ExchangeRateProvider';
import { Currency } from '../../domain/value-objects/Currency';
import { DateRange } from '../../domain/value-objects/DateRange';
import { HistoricalExchangeRate } from '../../../application/valuation/types';

/**
 * Altinkaynak Exchange Rate Provider
 * Uses Currency API to get exchange rates
 */
export class AltinkaynakExchangeRateProvider implements ExchangeRateProvider {
  private readonly baseUrl = 'https://static.altinkaynak.com';
  private readonly cache: Map<string, { rate: number; timestamp: Date }> = new Map();
  private readonly cacheTTL = 5 * 60 * 1000; // 5 minutes

  getName(): string {
    return 'AltinkaynakExchangeRate';
  }

  async isAvailable(): Promise<boolean> {
    try {
      const response = await axios.get(`${this.baseUrl}/Currency`, { timeout: 5000 });
      return response.status === 200 && Array.isArray(response.data);
    } catch {
      return false;
    }
  }

  /**
   * Parse price from Altinkaynak format
   */
  private parsePrice(priceStr: string): number {
    return parseFloat(priceStr.replace(/\./g, '').replace(',', '.'));
  }

  /**
   * Get currency rate from Altinkaynak API
   */
  private async getCurrencyRate(currencyCode: string): Promise<number | null> {
    try {
      const response = await axios.get(`${this.baseUrl}/Currency`, { timeout: 5000 });

      if (!Array.isArray(response.data)) {
        return null;
      }

      const item = response.data.find(
        (item) => item.Kod === currencyCode.toUpperCase()
      );

      if (!item) {
        return null;
      }

      // Return sell price (Satis) as rate
      return this.parsePrice(item.Satis);
    } catch (error) {
      console.error('Altinkaynak Exchange Rate API error:', error);
      return null;
    }
  }

  async getRate(from: Currency, to: Currency, date?: Date): Promise<number> {
    // If same currency, return 1.0
    if (from.equals(to)) {
      return 1.0;
    }

    // Check cache
    const cacheKey = `${from.code}_${to.code}`;
    const cached = this.cache.get(cacheKey);
    if (cached && !date && Date.now() - cached.timestamp.getTime() < this.cacheTTL) {
      return cached.rate;
    }

    // If date is provided, we can't get historical rates from this API
    if (date) {
      throw new Error('Historical exchange rates not available from Altinkaynak API');
    }

    // If converting to TRY, get rate directly
    if (to.code === 'TRY') {
      const rate = await this.getCurrencyRate(from.code);
      if (rate) {
        this.cache.set(cacheKey, { rate, timestamp: new Date() });
        return rate;
      }
    }

    // If converting from TRY, get inverse rate
    if (from.code === 'TRY') {
      const rate = await this.getCurrencyRate(to.code);
      if (rate) {
        const inverseRate = 1 / rate;
        this.cache.set(cacheKey, { rate: inverseRate, timestamp: new Date() });
        return inverseRate;
      }
    }

    // For other conversions, convert through TRY
    const fromToTry = await this.getRate(from, Currency.create('TRY'));
    const tryToTo = await this.getRate(Currency.create('TRY'), to);
    return fromToTry * tryToTo;
  }

  async getAllRates(
    baseCurrency: Currency,
    date?: Date
  ): Promise<Map<string, number>> {
    const rates = new Map<string, number>();

    if (date) {
      throw new Error('Historical exchange rates not available from Altinkaynak API');
    }

    // If base currency is TRY, get all rates directly
    if (baseCurrency.code === 'TRY') {
      try {
        const response = await axios.get(`${this.baseUrl}/Currency`, { timeout: 5000 });

        if (!Array.isArray(response.data)) {
          return rates;
        }

        for (const item of response.data) {
          const currencyCode = item.Kod.toUpperCase();
          if (currencyCode === 'TRY') {
            continue;
          }

          const rate = this.parsePrice(item.Satis);
          if (rate) {
            rates.set(`${currencyCode}_TRY`, rate);
            rates.set(`TRY_${currencyCode}`, 1 / rate); // Inverse rate
          }
        }
      } catch (error) {
        console.error('Altinkaynak Exchange Rate API error:', error);
      }
    } else {
      // For other base currencies, get TRY rates first
      const tryCurrency = Currency.create('TRY');
      let tryRates = new Map<string, number>();
      
      try {
        const response = await axios.get(`${this.baseUrl}/Currency`, { timeout: 5000 });
        if (Array.isArray(response.data)) {
          for (const item of response.data) {
            const currencyCode = item.Kod.toUpperCase();
            if (currencyCode === 'TRY') {
              continue;
            }
            const rate = this.parsePrice(item.Satis);
            if (rate) {
              tryRates.set(`${currencyCode}_TRY`, rate);
              tryRates.set(`TRY_${currencyCode}`, 1 / rate);
            }
          }
        }
      } catch (error) {
        console.error('Altinkaynak Exchange Rate API error:', error);
      }

      // Get base currency to TRY rate
      const baseToTry = await this.getRate(baseCurrency, tryCurrency);
      
      if (baseToTry) {
        // Add base currency to TRY rate
        rates.set(`${baseCurrency.code}_TRY`, baseToTry);
        rates.set(`TRY_${baseCurrency.code}`, 1 / baseToTry);
        
        // Convert all TRY rates to base currency
        for (const [key, value] of tryRates.entries()) {
          if (key.startsWith('TRY_')) {
            const toCurrency = key.split('_')[1];
            if (toCurrency !== baseCurrency.code) {
              const baseToCurrency = baseToTry * value;
              rates.set(`${baseCurrency.code}_${toCurrency}`, baseToCurrency);
              rates.set(`${toCurrency}_${baseCurrency.code}`, 1 / baseToCurrency);
            }
          }
        }
      }
    }

    return rates;
  }

  async getHistoricalRates(
    from: Currency,
    to: Currency,
    dateRange: DateRange
  ): Promise<HistoricalExchangeRate[]> {
    // Altinkaynak API doesn't provide historical data
    throw new Error('Historical exchange rates not available from Altinkaynak API');
  }
}
