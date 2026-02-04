import {
  StructuredInsight,
  NaturalLanguageInsight,
  AIAnalysisInput,
} from '../types';

/**
 * Interface for generating structured insights
 */
export interface StructuredInsightGenerator {
  /**
   * Generate structured insights from analysis data
   */
  generateInsights(input: AIAnalysisInput): Promise<StructuredInsight[]>;

  /**
   * Generate correlation insights
   */
  generateCorrelationInsights(
    correlations: any,
    input: AIAnalysisInput
  ): Promise<StructuredInsight[]>;

  /**
   * Generate risk insights
   */
  generateRiskInsights(
    riskAnalysis: any,
    input: AIAnalysisInput
  ): Promise<StructuredInsight[]>;

  /**
   * Generate trend insights
   */
  generateTrendInsights(
    valuationHistory: any[],
    input: AIAnalysisInput
  ): Promise<StructuredInsight[]>;
}

/**
 * Interface for generating natural language insights
 */
export interface NaturalLanguageInsightGenerator {
  /**
   * Generate natural language insights from structured insights
   */
  generateInsights(
    structuredInsights: StructuredInsight[],
    context: AIAnalysisInput
  ): Promise<NaturalLanguageInsight[]>;

  /**
   * Generate single insight in natural language
   */
  generateInsight(
    structuredInsight: StructuredInsight,
    context: AIAnalysisInput
  ): Promise<NaturalLanguageInsight>;
}
