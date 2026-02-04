import { AIAnalysisInput } from '../types';

/**
 * Grounded insight with evidence
 */
export interface GroundedInsight {
  originalText: string;
  groundedClaims: GroundedClaim[];
  sources: DataEvidence[];
}

export interface GroundedClaim {
  claim: string;
  evidence: DataEvidence[];
  confidence: number; // 0-1
}

export interface DataEvidence {
  type: 'correlation' | 'concentration' | 'trend' | 'calculation';
  value: number | string;
  source: string;
  timestamp?: Date;
}

/**
 * Interface for grounding LLM outputs in source data
 */
export interface DataGrounding {
  /**
   * Ground LLM output in source data
   */
  groundInsight(
    llmOutput: string,
    sourceData: AIAnalysisInput
  ): Promise<GroundedInsight>;

  /**
   * Find evidence for a claim in source data
   */
  findEvidence(
    claim: string,
    data: AIAnalysisInput
  ): Promise<DataEvidence[]>;

  /**
   * Extract claims from text
   */
  extractClaims(text: string): string[];

  /**
   * Check if claim is correlation-related
   */
  isCorrelationClaim(claim: string): boolean;

  /**
   * Check if claim is concentration-related
   */
  isConcentrationClaim(claim: string): boolean;

  /**
   * Check if claim is trend-related
   */
  isTrendClaim(claim: string): boolean;
}
