import axios from 'axios';
import { MarketPriceProvider } from '../../application/valuation/providers/MarketPriceProvider';
import { AssetIdentifier, AssetType } from '../../domain/value-objects/AssetIdentifier';
import { Price } from '../../domain/value-objects/Price';
import { Money } from '../../domain/value-objects/Money';
import { Currency } from '../../domain/value-objects/Currency';
import { DateRange } from '../../domain/value-objects/DateRange';

/**
 * TwelveData API Response Types
 */
interface TwelveDataResponse {
  meta: {
    symbol: string;
    interval: string;
    currency_base: string;
    currency_quote: string;
    exchange: string;
    type: string;
  };
  values: Array<{
    datetime: string;
    open: string;
    high: string;
    low: string;
    close: string;
    volume: string;
  }>;
  status: string;
  message?: string;
}

/**
 * TwelveData Price Provider
 * API: https://api.twelvedata.com/time_series
 * Supports: Stocks, Indices, Cryptocurrencies
 */
export class TwelveDataProvider implements MarketPriceProvider {
  private readonly baseUrl = 'https://api.twelvedata.com';
  private readonly apiKey: string;
  private readonly cache: Map<string, { price: Price; timestamp: Date }> = new Map();
  private readonly cacheTTL = 60 * 1000; // 1 minute

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.TWELVEDATA_API_KEY || '3bc21e9e75ea4c959270d1fe91ed4f97';
  }

  getName(): string {
    return 'TwelveData';
  }

  supports(assetType: AssetType): boolean {
    return assetType === AssetType.STOCK || assetType === AssetType.INDEX;
  }

  async isAvailable(): Promise<boolean> {
    try {
      const response = await axios.get(
        `${this.baseUrl}/time_series`,
        {
          params: {
            apikey: this.apiKey,
            symbol: 'AAPL',
            interval: '1min',
            outputsize: 1,
          },
          timeout: 5000,
        }
      );
      return response.status === 200 && response.data.status === 'ok';
    } catch {
      return false;
    }
  }

  async getCurrentPrice(identifier: AssetIdentifier): Promise<Price | null> {
    if (!this.supports(identifier.type)) {
      return null;
    }

    // Check cache
    const cacheKey = identifier.toString();
    const cached = this.cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp.getTime() < this.cacheTTL) {
      return cached.price;
    }

    try {
      // Try different symbol formats for different exchanges
      let symbolToUse = identifier.symbol;
      
      // Determine if this is likely a Turkish stock based on symbol search data
      // For now, we'll try without exchange first, then with exchange for Turkish stocks
      const symbolVariants: Array<{ symbol: string; exchange?: string }> = [
        { symbol: identifier.symbol }, // Try without exchange first
      ];
      
      // If symbol doesn't contain exchange suffix, try common ones
      if (!identifier.symbol.includes('.')) {
        // For Turkish stocks (typically 5-6 chars, all caps), try with exchange parameter
        // But be more conservative - only try exchange if we're confident it's Turkish
        const isLikelyTurkish = identifier.symbol.length >= 4 && identifier.symbol.length <= 6 
          && identifier.symbol === identifier.symbol.toUpperCase()
          && /^[A-Z]+$/.test(identifier.symbol); // Only letters, no numbers
        
        if (isLikelyTurkish) {
          // Likely Turkish stock - try with exchange parameter first (most likely to work)
          symbolVariants.push({ symbol: identifier.symbol, exchange: 'XIST' });
          symbolVariants.push({ symbol: `${identifier.symbol}.IS`, exchange: 'XIST' });
        } else {
          // Likely US or other international stock - don't add exchange
          // Only try alternative exchanges if needed
          symbolVariants.push({ symbol: `${identifier.symbol}.L` }); // London
          symbolVariants.push({ symbol: `${identifier.symbol}.F` }); // Frankfurt
        }
      }

      let lastError: any = null;
      
      for (const variant of symbolVariants) {
        try {
          console.log(`🔍 Trying symbol variant: ${variant.symbol}${variant.exchange ? ` with exchange: ${variant.exchange}` : ''}`);
          
          const params: any = {
            apikey: this.apiKey,
            symbol: variant.symbol,
            interval: '1min',
            outputsize: 1,
          };
          
          // Only add exchange if specified
          if (variant.exchange) {
            params.exchange = variant.exchange;
            console.log(`📊 Adding exchange parameter: ${variant.exchange} for ${variant.symbol}`);
          }
          
          const response = await axios.get<TwelveDataResponse>(
            `${this.baseUrl}/time_series`,
            {
              params,
              timeout: 5000,
            }
          );

          console.log(`📡 Response for ${variant.symbol}:`, {
            status: response.data.status,
            hasValues: !!response.data.values,
            valuesLength: response.data.values?.length,
            message: response.data.message,
            code: response.data.code,
            meta: response.data.meta,
          });

          if (response.data.status === 'error') {
            const errorCode = response.data.code;
            const errorMessage = response.data.message;
            
            console.warn(`⚠️ Twelve Data API error for ${variant.symbol}:`, {
              message: errorMessage,
              code: errorCode,
            });
            
            // Handle rate limiting - stop trying other variants
            if (errorCode === 429) {
              console.warn(`⏳ Rate limit hit (429). Stopping variant attempts to avoid more API calls.`);
              // Return null immediately to avoid more API calls
              return null;
            }
            
            // For 404 (symbol not found), continue to next variant
            if (errorCode === 404) {
              continue;
            }
            
            // For other errors, continue to next variant
            continue;
          }

          if (response.data.status === 'ok' && response.data.values && response.data.values.length > 0) {
            const latest = response.data.values[0];
            const priceValue = parseFloat(latest.close);
            
            if (isNaN(priceValue) || priceValue <= 0) {
              console.warn(`⚠️ Invalid price value for ${variant}:`, latest.close);
              continue;
            }
            
            const timestamp = new Date(latest.datetime);

            // Determine currency from API response or default to USD
            const currencyCode = response.data.meta?.currency_base || response.data.meta?.currency_quote || 'USD';
            const price = Price.create(
              Money.create(priceValue, Currency.create(currencyCode)),
              timestamp
            );

            // Cache it
            this.cache.set(cacheKey, { price, timestamp: new Date() });
            
            console.log(`✅ Price found for ${variant.symbol}:`, {
              price: priceValue,
              currency: currencyCode,
              exchange: variant.exchange || 'default',
            });

            return price;
          }
        } catch (variantError: any) {
          console.warn(`⚠️ Variant ${variant.symbol} failed:`, variantError.message);
          lastError = variantError;
          
          // If rate limited, stop trying other variants
          if (variantError.response?.status === 429 || variantError.response?.data?.code === 429) {
            console.warn(`⏳ Rate limit detected (429). Stopping variant attempts.`);
            return null;
          }
          
          continue;
        }
      }

      // If all variants failed, log the last error
      if (lastError) {
        console.error(`❌ All symbol variants failed for ${identifier.symbol}:`, lastError.message);
      }
      
      return null;
    } catch (error) {
      console.error('❌ TwelveData API error:', error);
      return null;
    }
  }

  async getCurrentPrices(
    identifiers: AssetIdentifier[]
  ): Promise<Map<AssetIdentifier, Price>> {
    const prices = new Map<AssetIdentifier, Price>();

    // TwelveData doesn't support batch requests, so fetch individually
    // But limit concurrent requests
    const batchSize = 5;
    for (let i = 0; i < identifiers.length; i += batchSize) {
      const batch = identifiers.slice(i, i + batchSize);
      const promises = batch.map((identifier) => this.getCurrentPrice(identifier));
      const results = await Promise.all(promises);

      results.forEach((price, index) => {
        if (price) {
          prices.set(batch[index], price);
        }
      });

      // Small delay between batches to avoid rate limiting
      if (i + batchSize < identifiers.length) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    }

    return prices;
  }

  async getHistoricalPrice(
    identifier: AssetIdentifier,
    date: Date
  ): Promise<Price | null> {
    if (!this.supports(identifier.type)) {
      return null;
    }

    try {
      // Format date for API (YYYY-MM-DD)
      const dateStr = date.toISOString().split('T')[0];

      const response = await axios.get<TwelveDataResponse>(
        `${this.baseUrl}/time_series`,
        {
          params: {
            apikey: this.apiKey,
            symbol: identifier.symbol,
            interval: '1day',
            start_date: dateStr,
            end_date: dateStr,
            outputsize: 1,
          },
          timeout: 5000,
        }
      );

      if (response.data.status !== 'ok' || !response.data.values || response.data.values.length === 0) {
        return null;
      }

      const latest = response.data.values[0];
      const priceValue = parseFloat(latest.close);
      const timestamp = new Date(latest.datetime);

      const currencyCode = response.data.meta.currency_base || 'USD';
      return Price.create(
        Money.create(priceValue, Currency.create(currencyCode)),
        timestamp
      );
    } catch (error) {
      console.error('TwelveData historical API error:', error);
      return null;
    }
  }

  async getHistoricalPrices(
    identifier: AssetIdentifier,
    dateRange: DateRange
  ): Promise<Price[]> {
    if (!this.supports(identifier.type)) {
      return [];
    }

    try {
      const startDate = dateRange.start.toISOString().split('T')[0];
      const endDate = dateRange.end.toISOString().split('T')[0];

      const response = await axios.get<TwelveDataResponse>(
        `${this.baseUrl}/time_series`,
        {
          params: {
            apikey: this.apiKey,
            symbol: identifier.symbol,
            interval: '1day',
            start_date: startDate,
            end_date: endDate,
            outputsize: 5000, // Max allowed
          },
          timeout: 10000,
        }
      );

      if (response.data.status !== 'ok' || !response.data.values) {
        return [];
      }

      const currencyCode = response.data.meta.currency_base || 'USD';
      return response.data.values.map((value) => {
        const priceValue = parseFloat(value.close);
        const timestamp = new Date(value.datetime);
        return Price.create(
          Money.create(priceValue, Currency.create(currencyCode)),
          timestamp
        );
      });
    } catch (error) {
      console.error('TwelveData historical API error:', error);
      return [];
    }
  }
}
