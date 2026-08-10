/**
 * Ported from packages/api-client portfolio queries + web portfolio-transfer types
 */
import type {Asset} from './asset';

export interface Portfolio {
  id: string;
  name: string;
  totalValue: number;
  currency: string;
  dailyChange?: number;
  dailyChangePercent?: number;
}

export interface PortfolioDetail extends Portfolio {
  assets: Array<{
    id: string;
    type: string;
    symbol: string;
    name: string;
    quantity: number;
    currentPrice: number;
    currentValue: number;
  }>;
}

export type PortfolioImportMode = 'replace' | 'merge';

export interface PortfolioExportPayload {
  version: number;
  app: string;
  exportedAt: string;
  assetCount: number;
  assets: Asset[];
}

/** Cloud sync payload row (apps/web/app/api/portfolio/sync) */
export type SyncAsset = {
  id?: string;
  type: string;
  symbol: string;
  name: string;
  quantity: number;
  purchasePrice: number;
  purchaseCurrency: string;
  purchaseDate: string;
  currentPrice?: number;
  currentCurrency?: string;
  currentValue?: number;
  currentValueInTRY?: number;
  gain?: number;
  gainPercent?: number;
  gainInTRY?: number;
};
