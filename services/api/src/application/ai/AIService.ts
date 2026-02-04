import { PortfolioId } from '../../domain/entities/PortfolioId';
import { DateRange } from '../../domain/value-objects/DateRange';
import {
  AIAnalysisInput,
  AIAnalysisOutput,
  CorrelationAnalysis,
  RiskAnalysis,
  StructuredInsight,
  NaturalLanguageInsight,
} from './types';

/**
 * Main AI Service Interface
 */
export interface AIService {
  /**
   * Analyze portfolio and generate comprehensive insights
   */
  analyzePortfolio(input: AIAnalysisInput): Promise<AIAnalysisOutput>;

  /**
   * Generate correlation insights
   */
  analyzeCorrelations(
    portfolioId: PortfolioId,
    dateRange: DateRange
  ): Promise<CorrelationAnalysis>;

  /**
   * Analyze portfolio risk
   */
  analyzeRisk(
    portfolioId: PortfolioId,
    dateRange: DateRange
  ): Promise<RiskAnalysis>;

  /**
   * Generate natural language insights from structured insights
   */
  generateInsights(
    structuredInsights: StructuredInsight[],
    context: AIAnalysisInput
  ): Promise<NaturalLanguageInsight[]>;
}
