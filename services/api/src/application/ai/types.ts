import { PortfolioId } from '../../domain/entities/PortfolioId';
import { AssetId } from '../../domain/entities/AssetId';
import { AssetIdentifier, AssetType } from '../../domain/value-objects/AssetIdentifier';
import { Currency } from '../../domain/value-objects/Currency';
import { Money } from '../../domain/value-objects/Money';
import { Price } from '../../domain/value-objects/Price';
import { Quantity } from '../../domain/value-objects/Quantity';
import { DateRange } from '../../domain/value-objects/DateRange';

/**
 * AI Analysis Input Contract
 */
export interface AIAnalysisInput {
  portfolioId: PortfolioId;
  dateRange: DateRange;
  baseCurrency: Currency;
  portfolio: PortfolioSnapshot;
  valuationHistory: ValuationSnapshot[];
  priceHistory: PriceHistoryEntry[];
  marketData: MarketData;
  metadata: AnalysisMetadata;
}

export interface PortfolioSnapshot {
  id: PortfolioId;
  name: string;
  baseCurrency: Currency;
  assets: AssetSnapshot[];
}

export interface AssetSnapshot {
  assetId: AssetId;
  identifier: AssetIdentifier;
  quantity: Quantity;
  purchasePrice: Money | null;
  purchaseDate: Date | null;
  currentPrice: Price;
  currentValue: Money;
  category: AssetType;
}

export interface PriceHistoryEntry {
  assetId: AssetId;
  identifier: AssetIdentifier;
  timestamp: Date;
  price: Price;
  value: Money;
}

export interface MarketData {
  assetPrices: Map<string, Price[]>; // AssetIdentifier.toString() -> Price[]
  exchangeRates: HistoricalExchangeRate[];
}

export interface HistoricalExchangeRate {
  from: Currency;
  to: Currency;
  rate: number;
  date: Date;
}

export interface AnalysisMetadata {
  analysisDate: Date;
  dataQuality: DataQuality;
  dataCompleteness: number; // 0-1
}

export interface DataQuality {
  score: number; // 0-1
  issues: string[];
  completeness: number; // 0-1
  freshness: number; // 0-1
}

/**
 * AI Analysis Output Contract
 */
export interface AIAnalysisOutput {
  portfolioId: PortfolioId;
  analysisDate: Date;
  dateRange: DateRange;
  structuredInsights: StructuredInsight[];
  naturalLanguageInsights: NaturalLanguageInsight[];
  correlations: CorrelationAnalysis;
  riskAnalysis: RiskAnalysis;
  metadata: OutputMetadata;
}

export interface StructuredInsight {
  id: string;
  type: InsightType;
  category: InsightCategory;
  severity: InsightSeverity;
  title: string;
  description: string;
  data: Record<string, unknown>;
  sources: DataSource[];
  confidence: number; // 0-1
  timestamp: Date;
}

export enum InsightType {
  CORRELATION = 'correlation',
  RISK = 'risk',
  CONCENTRATION = 'concentration',
  DIVERSIFICATION = 'diversification',
  TREND = 'trend',
  ANOMALY = 'anomaly',
}

export enum InsightCategory {
  ASSET_CLASS = 'asset_class',
  CURRENCY = 'currency',
  TIME_PERIOD = 'time_period',
  RISK_LEVEL = 'risk_level',
}

export enum InsightSeverity {
  INFO = 'info',
  WARNING = 'warning',
  CRITICAL = 'critical',
}

export interface NaturalLanguageInsight {
  id: string;
  structuredInsightId: string;
  text: string;
  explanation: string;
  sources: DataSource[];
  confidence: number;
  timestamp: Date;
}

export interface CorrelationAnalysis {
  assetCorrelations: AssetCorrelation[];
  categoryCorrelations: CategoryCorrelation[];
  correlationMatrix: CorrelationMatrix;
  significantCorrelations: SignificantCorrelation[];
}

export interface AssetCorrelation {
  asset1: AssetIdentifier;
  asset2: AssetIdentifier;
  correlation: number; // -1 to 1
  pValue: number; // Statistical significance
  period: DateRange;
  interpretation: string;
}

export interface CategoryCorrelation {
  category1: AssetType;
  category2: AssetType;
  correlation: number;
  pValue: number;
  interpretation: string;
}

export interface CorrelationMatrix {
  assets: AssetIdentifier[];
  matrix: number[][];
}

export interface SignificantCorrelation {
  asset1: AssetIdentifier;
  asset2: AssetIdentifier;
  correlation: number;
  strength: 'weak' | 'moderate' | 'strong';
  direction: 'positive' | 'negative';
  interpretation: string;
}

export interface RiskAnalysis {
  overallRisk: RiskLevel;
  riskScore: number; // 0-100
  riskFactors: RiskFactor[];
  concentrationRisk: ConcentrationRisk;
  diversificationScore: number; // 0-1
  recommendations: RiskRecommendation[];
}

export enum RiskLevel {
  LOW = 'low',
  MODERATE = 'moderate',
  HIGH = 'high',
  VERY_HIGH = 'very_high',
}

export interface RiskFactor {
  type: RiskFactorType;
  description: string;
  impact: 'low' | 'medium' | 'high';
  evidence: string[];
}

export enum RiskFactorType {
  CONCENTRATION = 'concentration',
  VOLATILITY = 'volatility',
  CURRENCY = 'currency',
  LIQUIDITY = 'liquidity',
  CORRELATION = 'correlation',
}

export interface ConcentrationRisk {
  assetConcentration: AssetConcentration[];
  categoryConcentration: CategoryConcentration[];
  currencyConcentration: CurrencyConcentration[];
  maxSingleAssetPercentage: number;
  maxCategoryPercentage: number;
}

export interface AssetConcentration {
  asset: AssetIdentifier;
  percentage: number;
  riskLevel: RiskLevel;
}

export interface CategoryConcentration {
  category: AssetType;
  percentage: number;
  riskLevel: RiskLevel;
}

export interface CurrencyConcentration {
  currency: Currency;
  percentage: number;
  riskLevel: RiskLevel;
}

export interface RiskRecommendation {
  type: RecommendationType;
  priority: 'low' | 'medium' | 'high';
  description: string;
  rationale: string;
  actionable: boolean;
}

export enum RecommendationType {
  DIVERSIFY = 'diversify',
  REDUCE_CONCENTRATION = 'reduce_concentration',
  HEDGE = 'hedge',
  REBALANCE = 'rebalance',
}

export interface DataSource {
  type: 'valuation' | 'price' | 'market_data' | 'calculation';
  reference: string;
  timestamp: Date;
  reliability: number; // 0-1
}

export interface OutputMetadata {
  confidence: number; // 0-1
  dataQuality: DataQuality;
  sources: DataSource[];
  disclaimer: string;
}
