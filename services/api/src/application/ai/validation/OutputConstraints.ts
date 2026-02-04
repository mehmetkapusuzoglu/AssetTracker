/**
 * Interface for applying constraints to LLM output
 */
export interface OutputConstraints {
  /**
   * Apply constraints to LLM output
   */
  applyConstraints(output: string): string;

  /**
   * Remove predictive language
   */
  removePredictiveLanguage(text: string): string;

  /**
   * Add disclaimers
   */
  addDisclaimers(text: string): string;

  /**
   * Ensure data references
   */
  ensureDataReferences(text: string): string;
}

/**
 * Implementation of output constraints
 */
export class OutputConstraintsImpl implements OutputConstraints {
  private readonly predictivePatterns = [
    /will (?:continue|grow|increase|decrease)/gi,
    /is going to/gi,
    /will likely/gi,
    /should (?:buy|sell|invest)/gi,
    /guaranteed/gi,
    /certain to/gi,
    /will definitely/gi,
    /is guaranteed to/gi,
  ];

  private readonly replacements: Array<[RegExp, string]> = [
    [/will continue/g, 'has shown'],
    [/will grow/g, 'has grown'],
    [/will increase/g, 'has increased'],
    [/will decrease/g, 'has decreased'],
    [/is going to/g, 'may'],
    [/should buy/g, 'you might consider'],
    [/should sell/g, 'you might consider selling'],
    [/guaranteed/g, 'historically'],
    [/certain to/g, 'may'],
    [/will definitely/g, 'has'],
  ];

  applyConstraints(output: string): string {
    let constrained = output;

    // Remove predictive language
    constrained = this.removePredictiveLanguage(constrained);

    // Add disclaimers
    constrained = this.addDisclaimers(constrained);

    // Ensure data references
    constrained = this.ensureDataReferences(constrained);

    return constrained;
  }

  removePredictiveLanguage(text: string): string {
    let result = text;
    for (const [pattern, replacement] of this.replacements) {
      result = result.replace(pattern, replacement);
    }
    return result;
  }

  addDisclaimers(text: string): string {
    let result = text;

    // Add past performance disclaimer if not present
    if (!text.toLowerCase().includes('past performance')) {
      result += '\n\nNote: Past performance does not guarantee future results.';
    }

    // Add advisory disclaimer if not present
    if (!text.toLowerCase().includes('advisory') && !text.toLowerCase().includes('not investment advice')) {
      result += '\n\nThis is advisory information based on historical data, not investment advice.';
    }

    return result;
  }

  ensureDataReferences(text: string): string {
    // Check if text references specific data
    const hasNumbers = /\d+/.test(text);
    const hasPercentages = /%\s*/.test(text);
    const hasTimeReferences = /(?:past|over|during|last)\s+(?:week|month|quarter|year|days?|months?)/i.test(text);

    // If no data references, add a note
    if (!hasNumbers && !hasPercentages && !hasTimeReferences) {
      return text + '\n\n(Note: This insight is based on general patterns in your portfolio data.)';
    }

    return text;
  }

  /**
   * Check if text contains predictive language
   */
  containsPredictiveLanguage(text: string): boolean {
    return this.predictivePatterns.some(pattern => pattern.test(text));
  }
}
