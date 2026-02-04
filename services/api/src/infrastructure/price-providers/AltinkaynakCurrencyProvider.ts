import axios from 'axios';
import { MarketPriceProvider } from '../../application/valuation/providers/MarketPriceProvider';
import { AssetIdentifier, AssetType } from '../../domain/value-objects/AssetIdentifier';
import { Price } from '../../domain/value-objects/Price';
import { Money } from '../../domain/value-objects/Money';
import { Currency } from '../../domain/value-objects/Currency';
import { DateRange } from '../../domain/value-objects/DateRange';

/**
 * Altinkaynak Currency API Response Types
 */
interface AltinkaynakCurrencyItem {
  Id: number;
  Alis: string; // Buy price
  Satis: string; // Sell price
  Kod: string; // Currency code (USD, EUR, etc.)
  Aciklama: string;
  MobilAciklama: string;
  GuncellenmeZamani: string; // Update time
  Main: boolean;
  DataGroup: number;
  WebGroup: number | null;
  WidgetAciklama: string;
  Change: number; // Percentage change
}

/**
 * Altinkaynak Currency Price Provider
 * API: https://static.altinkaynak.com/Currency
 */
export class AltinkaynakCurrencyProvider implements MarketPriceProvider {
  private readonly baseUrl = 'https://static.altinkaynak.com';
  private readonly cache: Map<string, { price: Price; timestamp: Date }> = new Map();
  private readonly cacheTTL = 60 * 1000; // 1 minute

  getName(): string {
    return 'AltinkaynakCurrency';
  }

  supports(assetType: AssetType): boolean {
    return assetType === AssetType.CURRENCY || assetType === AssetType.CASH;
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
   * Parse price from Altinkaynak format (e.g., "34.1234")
   */
  private parsePrice(priceStr: string): number {
    // Remove dots (thousand separators) and replace comma with dot (decimal)
    return parseFloat(priceStr.replace(/\./g, '').replace(',', '.'));
  }

  /**
   * Parse timestamp from Altinkaynak format (e.g., "22.01.2026 16:39:37")
   */
  private parseTimestamp(timeStr: string): Date {
    const [datePart, timePart] = timeStr.split(' ');
    const [day, month, year] = datePart.split('.');
    return new Date(`${year}-${month}-${day}T${timePart}`);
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
      const response = await axios.get<AltinkaynakCurrencyItem[]>(
        `${this.baseUrl}/Currency`,
        { timeout: 5000 }
      );

      if (!Array.isArray(response.data) || response.data.length === 0) {
        return null;
      }

      // Find currency by symbol (e.g., USD, EUR)
      const item = response.data.find(
        (item) => item.Kod === identifier.symbol.toUpperCase()
      );

      if (!item) {
        return null;
      }

      // Use sell price (Satis) as market price
      const priceValue = this.parsePrice(item.Satis);
      const timestamp = this.parseTimestamp(item.GuncellenmeZamani);

      // Currency prices are in TRY
      const price = Price.create(
        Money.create(priceValue, Currency.create('TRY')),
        timestamp
      );

      // Cache it
      this.cache.set(cacheKey, { price, timestamp: new Date() });

      return price;
    } catch (error) {
      console.error('Altinkaynak Currency API error:', error);
      return null;
    }
  }

  async getCurrentPrices(
    identifiers: AssetIdentifier[]
  ): Promise<Map<AssetIdentifier, Price>> {
    const prices = new Map<AssetIdentifier, Price>();

    // Fetch all at once
    try {
      const response = await axios.get<AltinkaynakCurrencyItem[]>(
        `${this.baseUrl}/Currency`,
        { timeout: 5000 }
      );

      if (!Array.isArray(response.data)) {
        return prices;
      }

      for (const identifier of identifiers) {
        if (!this.supports(identifier.type)) {
          continue;
        }

        const item = response.data.find(
          (item) => item.Kod === identifier.symbol.toUpperCase()
        );

        if (item) {
          const priceValue = this.parsePrice(item.Satis);
          const timestamp = this.parseTimestamp(item.GuncellenmeZamani);

          const price = Price.create(
            Money.create(priceValue, Currency.create('TRY')),
            timestamp
          );

          prices.set(identifier, price);
        }
      }
    } catch (error) {
      console.error('Altinkaynak Currency API error:', error);
    }

    return prices;
  }

  async getHistoricalPrice(
    identifier: AssetIdentifier,
    date: Date
  ): Promise<Price | null> {
    // Altinkaynak API doesn't provide historical data
    return null;
  }

  async getHistoricalPrices(
    identifier: AssetIdentifier,
    dateRange: DateRange
  ): Promise<Price[]> {
    // Altinkaynak API doesn't provide historical data
    return [];
  }
}
