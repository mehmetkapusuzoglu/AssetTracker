import { Price } from '../../../domain/value-objects/Price';
import { Currency } from '../../../domain/value-objects/Currency';
import { AssetIdentifier } from '../../../domain/value-objects/AssetIdentifier';
import { ExchangeRateProvider } from './ExchangeRateProvider';

/**
 * Service for normalizing prices to base currency
 */
export interface ExchangeRateService {
  /**
   * Normalize price to base currency
   */
  normalizePrice(
    price: Price,
    baseCurrency: Currency,
    date?: Date
  ): Promise<Price>;

  /**
   * Normalize multiple prices
   */
  normalizePrices(
    prices: Map<AssetIdentifier, Price>,
    baseCurrency: Currency,
    date?: Date
  ): Promise<Map<AssetIdentifier, Price>>;

  /**
   * Get all exchange rates for base currency
   */
  getAllRates(baseCurrency: Currency, date?: Date): Promise<Map<string, number>>;
}

/**
 * Implementation of ExchangeRateService
 */
export class ExchangeRateServiceImpl implements ExchangeRateService {
  constructor(private exchangeRateProvider: ExchangeRateProvider) {}

  async normalizePrice(
    price: Price,
    baseCurrency: Currency,
    date?: Date
  ): Promise<Price> {
    // If already in base currency, return as-is
    if (price.value.currency.equals(baseCurrency)) {
      return price;
    }

    // Get exchange rate
    const rate = await this.exchangeRateProvider.getRate(
      price.value.currency,
      baseCurrency,
      date
    );

    // Convert price
    const convertedValue = price.value.convertTo(baseCurrency, rate);

    // Return new price with converted value
    return Price.create(convertedValue, price.timestamp);
  }

  async normalizePrices(
    prices: Map<AssetIdentifier, Price>,
    baseCurrency: Currency,
    date?: Date
  ): Promise<Map<AssetIdentifier, Price>> {
    const normalized = new Map<AssetIdentifier, Price>();

    // Get all exchange rates at once for efficiency
    const allRates = await this.exchangeRateProvider.getAllRates(
      baseCurrency,
      date
    );

    for (const [identifier, price] of prices.entries()) {
      if (price.value.currency.equals(baseCurrency)) {
        normalized.set(identifier, price);
      } else {
        const rateKey = `${price.value.currency.code}_${baseCurrency.code}`;
        const rate = allRates.get(rateKey);

        if (!rate) {
          throw new Error(
            `Exchange rate not found: ${price.value.currency.code} to ${baseCurrency.code}`
          );
        }

        const convertedValue = price.value.convertTo(baseCurrency, rate);
        normalized.set(identifier, Price.create(convertedValue, price.timestamp));
      }
    }

    return normalized;
  }

  async getAllRates(
    baseCurrency: Currency,
    date?: Date
  ): Promise<Map<string, number>> {
    return await this.exchangeRateProvider.getAllRates(baseCurrency, date);
  }
}
