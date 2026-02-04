import { Request, Response } from 'express';
import axios from 'axios';

const ALTINKAYNAK_BASE_URL = 'https://static.altinkaynak.com';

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

export interface CurrencyType {
  kod: string;
  widgetAciklama: string;
  aciklama: string;
  mobilAciklama: string;
  satis: string; // Price as string (e.g., "34.20")
  satisNumeric: number; // Parsed price
  alis: string;
  alisNumeric: number;
}

export class CurrencyController {
  /**
   * Parse price from Altinkaynak format (e.g., "34.20")
   */
  private parsePrice(priceStr: string): number {
    // Remove dots (thousand separators) and replace comma with dot (decimal)
    return parseFloat(priceStr.replace(/\./g, '').replace(',', '.'));
  }

  /**
   * Get all currency types from Altinkaynak API
   */
  async getCurrencyTypes(req: Request, res: Response) {
    try {
      console.log('🔍 Fetching currency types from Altinkaynak...');

      const response = await axios.get<AltinkaynakCurrencyItem[]>(
        `${ALTINKAYNAK_BASE_URL}/Currency`,
        { timeout: 5000 }
      );

      if (!Array.isArray(response.data) || response.data.length === 0) {
        return res.status(404).json({
          error: 'No currency types found',
        });
      }

      // Map to our format
      const currencyTypes: CurrencyType[] = response.data.map((item) => ({
        kod: item.Kod,
        widgetAciklama: item.WidgetAciklama,
        aciklama: item.Aciklama,
        mobilAciklama: item.MobilAciklama,
        satis: item.Satis,
        satisNumeric: this.parsePrice(item.Satis),
        alis: item.Alis,
        alisNumeric: this.parsePrice(item.Alis),
      }));

      console.log(`✅ Found ${currencyTypes.length} currency types`);

      res.json({
        currencyTypes,
      });
    } catch (error: any) {
      console.error('❌ Error fetching currency types:', error);
      res.status(500).json({
        error: 'Failed to fetch currency types',
        message: error.message,
      });
    }
  }

  /**
   * Get currency details by code
   */
  async getCurrencyDetails(req: Request, res: Response) {
    try {
      const { kod } = req.query;

      if (!kod || typeof kod !== 'string') {
        return res.status(400).json({
          error: 'Kod parameter is required',
        });
      }

      console.log(`🔍 Fetching currency details for code: ${kod}`);

      const response = await axios.get<AltinkaynakCurrencyItem[]>(
        `${ALTINKAYNAK_BASE_URL}/Currency`,
        { timeout: 5000 }
      );

      if (!Array.isArray(response.data) || response.data.length === 0) {
        return res.status(404).json({
          error: 'No currency data found',
        });
      }

      const item = response.data.find((item) => item.Kod === kod.toUpperCase());

      if (!item) {
        return res.status(404).json({
          error: `Currency with code ${kod} not found`,
        });
      }

      const currencyDetails: CurrencyType = {
        kod: item.Kod,
        widgetAciklama: item.WidgetAciklama,
        aciklama: item.Aciklama,
        mobilAciklama: item.MobilAciklama,
        satis: item.Satis,
        satisNumeric: this.parsePrice(item.Satis),
        alis: item.Alis,
        alisNumeric: this.parsePrice(item.Alis),
      };

      console.log(`✅ Found currency details for ${kod}:`, currencyDetails);

      res.json(currencyDetails);
    } catch (error: any) {
      console.error('❌ Error fetching currency details:', error);
      res.status(500).json({
        error: 'Failed to fetch currency details',
        message: error.message,
      });
    }
  }
}
