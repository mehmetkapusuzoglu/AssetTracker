import { Request, Response } from 'express';
import axios from 'axios';

const ALTINKAYNAK_BASE_URL = 'https://static.altinkaynak.com';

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

export interface GoldType {
  kod: string;
  widgetAciklama: string;
  mobilAciklama: string;
  satis: string; // Price as string (e.g., "6.841,17")
  satisNumeric: number; // Parsed price
  alis: string;
  alisNumeric: number;
}

export class GoldController {
  /**
   * Parse price from Altinkaynak format (e.g., "6.841,17")
   */
  private parsePrice(priceStr: string): number {
    // Remove dots (thousand separators) and replace comma with dot (decimal)
    return parseFloat(priceStr.replace(/\./g, '').replace(',', '.'));
  }

  /**
   * Get all gold types from Altinkaynak API
   */
  async getGoldTypes(req: Request, res: Response) {
    try {
      console.log('🔍 Fetching gold types from Altinkaynak...');

      const response = await axios.get<AltinkaynakGoldItem[]>(
        `${ALTINKAYNAK_BASE_URL}/Gold`,
        { timeout: 5000 }
      );

      if (!Array.isArray(response.data) || response.data.length === 0) {
        return res.status(404).json({
          error: 'No gold types found',
        });
      }

      // Map to our format and drop blank/incomplete rows
      const goldTypes: GoldType[] = response.data
        .map((item) => ({
          kod: item.Kod,
          widgetAciklama: item.WidgetAciklama,
          mobilAciklama: item.MobilAciklama,
          satis: item.Satis,
          satisNumeric: this.parsePrice(item.Satis),
          alis: item.Alis,
          alisNumeric: this.parsePrice(item.Alis),
        }))
        .filter((item) => {
          const kod = String(item.kod ?? '').trim();
          const label = String(item.widgetAciklama || item.mobilAciklama || '').trim();
          return Boolean(kod && label);
        });

      console.log(`✅ Found ${goldTypes.length} gold types`);

      res.json({
        goldTypes,
      });
    } catch (error: any) {
      console.error('❌ Error fetching gold types:', error);
      res.status(500).json({
        error: 'Failed to fetch gold types',
        message: error.message,
      });
    }
  }

  /**
   * Get gold details by code
   */
  async getGoldDetails(req: Request, res: Response) {
    try {
      const { kod } = req.query;

      if (!kod || typeof kod !== 'string') {
        return res.status(400).json({
          error: 'Kod parameter is required',
        });
      }

      console.log(`🔍 Fetching gold details for code: ${kod}`);

      const response = await axios.get<AltinkaynakGoldItem[]>(
        `${ALTINKAYNAK_BASE_URL}/Gold`,
        { timeout: 5000 }
      );

      if (!Array.isArray(response.data) || response.data.length === 0) {
        return res.status(404).json({
          error: 'No gold data found',
        });
      }

      const item = response.data.find((item) => item.Kod === kod.toUpperCase());

      if (!item) {
        return res.status(404).json({
          error: `Gold type with code ${kod} not found`,
        });
      }

      const goldDetails: GoldType = {
        kod: item.Kod,
        widgetAciklama: item.WidgetAciklama,
        mobilAciklama: item.MobilAciklama,
        satis: item.Satis,
        satisNumeric: this.parsePrice(item.Satis),
        alis: item.Alis,
        alisNumeric: this.parsePrice(item.Alis),
      };

      console.log(`✅ Found gold details for ${kod}:`, goldDetails);

      res.json(goldDetails);
    } catch (error: any) {
      console.error('❌ Error fetching gold details:', error);
      res.status(500).json({
        error: 'Failed to fetch gold details',
        message: error.message,
      });
    }
  }
}
