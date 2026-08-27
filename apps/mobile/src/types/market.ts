/**
 * Market instrument types from web lib/*-api.ts
 */

export interface CurrencyType {
  kod: string;
  widgetAciklama: string;
  aciklama: string;
  mobilAciklama: string;
  satis: string;
  satisNumeric: number;
  alis: string;
  alisNumeric: number;
}

export interface GoldType {
  kod: string;
  widgetAciklama: string;
  mobilAciklama: string;
  satis: string;
  satisNumeric: number;
  alis: string;
  alisNumeric: number;
}

export interface SilverType {
  kod: string;
  widgetAciklama: string;
  mobilAciklama: string;
  satis: string;
  satisNumeric: number;
  alis: string;
  alisNumeric: number;
}

export interface StockSymbol {
  symbol: string;
  name: string;
  currency: string;
  exchange: string;
  country: string;
}

export interface StockDetails {
  symbol: string;
  name: string;
  currentPrice: number | null;
  currency: string;
  priceAvailable?: boolean;
  message?: string;
}

export interface Fund {
  fon_kodu: string;
  fon_adi: string;
  [key: string]: unknown;
}

export interface FundPrice {
  fon_kodu: string;
  fon_adi: string;
  son_fiyat: number;
  tarih: string;
  [key: string]: unknown;
}

export interface Crypto {
  symbol: string;
  name: string;
  base_asset: string;
  quote_asset: string;
  [key: string]: unknown;
}

export interface CryptoPrice {
  symbol: string;
  name: string;
  last_price: number;
  date: string;
  base_asset: string;
  quote_asset: string;
  [key: string]: unknown;
}

export interface PriceResponse {
  type: string;
  symbol: string;
  price: {
    value: number;
    buyValue?: number;
    currency: string;
    timestamp: string;
  };
}

export interface PriceWithCurrency {
  value: number;
  buyValue: number;
  currency: string;
}

export interface ExchangeRateResponse {
  from: string;
  to: string;
  rate: number;
  timestamp: string;
}
