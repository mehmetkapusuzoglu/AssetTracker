/**
 * Shared asset types
 */

export enum AssetType {
  CURRENCY = 'CURRENCY',
  CASH = 'CASH',
  GOLD = 'GOLD',
  SILVER = 'SILVER',
  STOCK = 'STOCK',
  INDEX = 'INDEX',
}

export interface Asset {
  id: string;
  type: AssetType;
  symbol: string;
  name: string;
  quantity: number;
  purchasePrice?: number;
  purchaseDate?: string;
  currency: string;
}
