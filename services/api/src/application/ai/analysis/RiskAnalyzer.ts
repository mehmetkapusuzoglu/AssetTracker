import {
  RiskAnalysis,
  RiskFactor,
  ConcentrationRisk,
  RiskRecommendation,
  PortfolioSnapshot,
  ValuationSnapshot,
} from '../types';
import { PortfolioId } from '../../../domain/entities/PortfolioId';
import { DateRange } from '../../../domain/value-objects/DateRange';

/**
 * Interface for risk analysis
 */
export interface RiskAnalyzer {
  /**
   * Analyze overall portfolio risk
   */
  analyzeRisk(
    portfolio: PortfolioSnapshot,
    valuationHistory: ValuationSnapshot[]
  ): Promise<RiskAnalysis>;

  /**
   * Calculate concentration risk
   */
  calculateConcentrationRisk(
    portfolio: PortfolioSnapshot
  ): Promise<ConcentrationRisk>;

  /**
   * Calculate diversification score
   */
  calculateDiversificationScore(
    portfolio: PortfolioSnapshot
  ): Promise<number>; // 0-1

  /**
   * Identify risk factors
   */
  identifyRiskFactors(
    portfolio: PortfolioSnapshot,
    valuationHistory: ValuationSnapshot[]
  ): Promise<RiskFactor[]>;

  /**
   * Generate risk recommendations
   */
  generateRiskRecommendations(
    riskAnalysis: RiskAnalysis
  ): Promise<RiskRecommendation[]>;
}
