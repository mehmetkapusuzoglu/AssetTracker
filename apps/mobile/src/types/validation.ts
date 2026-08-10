/** Ported from apps/web/lib/validation.ts */

export interface ValidationError {
  field: string;
  message: string;
}

export interface AssetFormData {
  type: string;
  symbol: string;
  name: string;
  quantity: string;
  purchasePrice: string;
  purchaseDate: string;
  purchaseCurrency?: string;
}
