import {
  NaturalLanguageInsight,
  AIAnalysisInput,
  StructuredInsight,
} from '../types';

/**
 * Validation result
 */
export interface ValidationResult {
  isValid: boolean;
  checks: ValidationCheck[];
  confidence: number; // 0-1
}

export interface ValidationCheck {
  passed: boolean;
  name: string;
  issues: string[];
}

/**
 * Interface for validating AI-generated insights
 */
export interface InsightValidator {
  /**
   * Validate insight against source data
   */
  validateInsight(
    insight: NaturalLanguageInsight,
    sourceData: AIAnalysisInput
  ): Promise<ValidationResult>;

  /**
   * Check if insight references actual data
   */
  checkDataReferences(
    insight: NaturalLanguageInsight,
    data: AIAnalysisInput
  ): Promise<ValidationCheck>;

  /**
   * Check numerical accuracy
   */
  checkNumericalAccuracy(
    insight: NaturalLanguageInsight,
    structuredInsight: StructuredInsight
  ): Promise<ValidationCheck>;

  /**
   * Check temporal accuracy
   */
  checkTemporalAccuracy(
    insight: NaturalLanguageInsight,
    data: AIAnalysisInput
  ): Promise<ValidationCheck>;

  /**
   * Check for predictive language
   */
  checkPredictiveLanguage(
    insight: NaturalLanguageInsight
  ): Promise<ValidationCheck>;

  /**
   * Check logical consistency
   */
  checkLogicalConsistency(
    insight: NaturalLanguageInsight,
    data: AIAnalysisInput
  ): Promise<ValidationCheck>;
}
