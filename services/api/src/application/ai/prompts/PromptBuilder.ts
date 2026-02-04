import { AIAnalysisInput, StructuredInsight } from '../types';

/**
 * LLM Prompt structure
 */
export interface LLMPrompt {
  system: string;
  context: string;
  data: string;
  task: string;
  constraints: string;
  examples: string;
  outputFormat: string;
}

/**
 * Interface for building prompts for LLM
 */
export interface PromptBuilder {
  /**
   * Build system prompt
   */
  buildSystemPrompt(): string;

  /**
   * Build context prompt from input data
   */
  buildContextPrompt(input: AIAnalysisInput): string;

  /**
   * Build correlation analysis prompt
   */
  buildCorrelationPrompt(
    correlations: any,
    input: AIAnalysisInput
  ): LLMPrompt;

  /**
   * Build risk analysis prompt
   */
  buildRiskPrompt(
    riskAnalysis: any,
    input: AIAnalysisInput
  ): LLMPrompt;

  /**
   * Build trend analysis prompt
   */
  buildTrendPrompt(
    valuationHistory: any[],
    input: AIAnalysisInput
  ): LLMPrompt;

  /**
   * Build natural language generation prompt
   */
  buildNLGPrompt(
    structuredInsight: StructuredInsight,
    context: AIAnalysisInput
  ): LLMPrompt;
}
