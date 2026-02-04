import axios from 'axios';
import { MarketPriceProvider } from '../../application/valuation/providers/MarketPriceProvider';
import { AssetIdentifier, AssetType } from '../../domain/value-objects/AssetIdentifier';
import { Price } from '../../domain/value-objects/Price';
import { Money } from '../../domain/value-objects/Money';
import { Currency } from '../../domain/value-objects/Currency';
import { DateRange } from '../../domain/value-objects/DateRange';

/**
 * Altinkaynak Gold API Response Types
 */
interface AltinkaynakGoldItem {
  Id: number;
  Alis: string; // Buy price
  Satis: string; // Sell price
  Kod: string; // Code (HH, CH, GA, etc.)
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
 * Altinkaynak Gold Price Provider
 * API: https://static.altinkaynak.com/Gold
 */
export class AltinkaynakGoldProvider implements MarketPriceProvider {
  private readonly baseUrl = 'https://static.altinkaynak.com';
  private readonly cache: Map<string, { price: Price; timestamp: Date }> = new Map();
  private readonly cacheTTL = 60 * 1000; // 1 minute

  getName(): string {
    return 'AltinkaynakGold';
  }

  supports(assetType: AssetType): boolean {
    return assetType === AssetType.GOLD || assetType === AssetType.SILVER;
  }

  async isAvailable(): Promise<boolean> {
    try {
      const response = await axios.get(`${this.baseUrl}/Gold`, { timeout: 5000 });
      return response.status === 200 && Array.isArray(response.data);
    } catch {
      return false;
    }
  }

  /**
   * Map Altinkaynak codes to our asset symbols
   */
  private mapCodeToSymbol(code: string): string {
    const codeMap: Record<string, string> = {
      HH: 'GOLD', // Has Altın (Pure Gold)
      CH: 'GOLD', // Külçe (Gold Bar)
      GA: 'GOLD', // Gram (24 Karat)
      GAT22: 'GOLD22', // 22 Karat Gram
      B: 'GOLD22', // 22 Karat Hurda
    };
    return codeMap[code] || 'GOLD';
  }

  /**
   * Parse price from Altinkaynak format (e.g., "6.841,17")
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
      const response = await axios.get<AltinkaynakGoldItem[]>(
        `${this.baseUrl}/Gold`,
        { timeout: 5000 }
      );

      if (!Array.isArray(response.data) || response.data.length === 0) {
        return null;
      }

      // Find matching item by symbol (Kod)
      // Symbol should match the Altinkaynak Kod (e.g., HH, CH, GA, GAT22, B)
      let item = response.data.find(
        (item) => item.Kod === identifier.symbol.toUpperCase()
      );

      // Fallback: If symbol is "GOLD" (generic), use "HH" (Has Altın - 24 ayar) as default
      if (!item && identifier.symbol.toUpperCase() === 'GOLD') {
        console.log(`⚠️ Generic "GOLD" symbol used, falling back to "HH" (Has Altın)`);
        item = response.data.find(
          (item) => item.Kod === 'HH'
        );
      }

      if (!item) {
        console.warn(`Gold type with code ${identifier.symbol} not found. Available codes:`, 
          response.data.map(d => d.Kod).join(', '));
        return null;
      }

      console.log(`✅ Found gold price for ${identifier.symbol} (${item.WidgetAciklama}): ${item.Satis} TRY`);

      // Use sell price (Satis) as market price
      const priceValue = this.parsePrice(item.Satis);
      const timestamp = this.parseTimestamp(item.GuncellenmeZamani);

      const price = Price.create(
        Money.create(priceValue, Currency.create('TRY')),
        timestamp
      );

      // Cache it
      this.cache.set(cacheKey, { price, timestamp: new Date() });

      return price;
    } catch (error) {
      console.error('Altinkaynak Gold API error:', error);
      return null;
    }
  }

  async getCurrentPrices(
    identifiers: AssetIdentifier[]
  ): Promise<Map<AssetIdentifier, Price>> {
    const prices = new Map<AssetIdentifier, Price>();

    // Fetch all at once
    try {
      const response = await axios.get<AltinkaynakGoldItem[]>(
        `${this.baseUrl}/Gold`,
        { timeout: 5000 }
      );

      if (!Array.isArray(response.data)) {
        return prices;
      }

      for (const identifier of identifiers) {
        if (!this.supports(identifier.type)) {
          continue;
        }

        // Find matching item by symbol (Kod)
        // Symbol should match the Altinkaynak Kod (e.g., HH, CH, GA, GAT22, B)
        let item = response.data.find(
          (item) => item.Kod === identifier.symbol.toUpperCase()
        );

        // Fallback: If symbol is "GOLD" (generic), use "HH" (Has Altın - 24 ayar) as default
        if (!item && identifier.symbol.toUpperCase() === 'GOLD') {
          console.log(`⚠️ Generic "GOLD" symbol used for ${identifier.toString()}, falling back to "HH" (Has Altın)`);
          item = response.data.find(
            (item) => item.Kod === 'HH'
          );
        }

        if (item) {
          const priceValue = this.parsePrice(item.Satis);
          const timestamp = this.parseTimestamp(item.GuncellenmeZamani);

          const price = Price.create(
            Money.create(priceValue, Currency.create('TRY')),
            timestamp
          );

          prices.set(identifier, price);
          console.log(`✅ Found gold price for ${identifier.symbol} (${item.WidgetAciklama}): ${item.Satis} TRY`);
        } else {
          console.warn(`⚠️ Gold type with code ${identifier.symbol} not found. Available codes:`, 
            response.data.map(d => d.Kod).join(', '));
        }
      }
    } catch (error) {
      console.error('Altinkaynak Gold API error:', error);
    }

    return prices;
  }

  async getHistoricalPrice(
    identifier: AssetIdentifier,
    date: Date
  ): Promise<Price | null> {
    // Altinkaynak API doesn't provide historical data
    // Would need to use our database or another source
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
