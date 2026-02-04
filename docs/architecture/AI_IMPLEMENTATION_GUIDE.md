# AI Implementation Guide

## Overview

This guide provides implementation details for integrating AI features into the personal finance application.

## Architecture Components

### 1. Data Collection Layer

Collects and prepares data for AI analysis:

```typescript
class DataCollector {
  async collectPortfolioData(
    portfolioId: PortfolioId,
    dateRange: DateRange
  ): Promise<AIAnalysisInput> {
    // Collect portfolio snapshot
    const portfolio = await this.portfolioRepository.findById(portfolioId);
    
    // Collect valuation history
    const valuationHistory = await this.valuationRepository
      .findByPortfolioAndDateRange(portfolioId, dateRange);
    
    // Collect price history
    const priceHistory = await this.collectPriceHistory(portfolio, dateRange);
    
    // Collect market data
    const marketData = await this.collectMarketData(portfolio, dateRange);
    
    // Assess data quality
    const dataQuality = this.assessDataQuality(
      valuationHistory,
      priceHistory,
      marketData
    );
    
    return {
      portfolioId,
      dateRange,
      baseCurrency: portfolio.getBaseCurrency(),
      portfolio: this.createPortfolioSnapshot(portfolio),
      valuationHistory,
      priceHistory,
      marketData,
      metadata: {
        analysisDate: new Date(),
        dataQuality,
        dataCompleteness: this.calculateCompleteness(
          valuationHistory,
          priceHistory
        ),
      },
    };
  }
}
```

### 2. Analysis Engine Layer

Performs statistical analysis:

```typescript
class CorrelationAnalyzerImpl implements CorrelationAnalyzer {
  async calculateCorrelations(
    priceHistory: PriceHistoryEntry[]
  ): Promise<CorrelationAnalysis> {
    // Group prices by asset
    const pricesByAsset = this.groupPricesByAsset(priceHistory);
    
    // Calculate correlation matrix
    const matrix = this.calculateCorrelationMatrix(pricesByAsset);
    
    // Find significant correlations
    const significant = await this.findSignificantCorrelations(
      matrix,
      0.5, // threshold
      0.05 // p-value threshold
    );
    
    // Generate interpretations
    const interpretations = significant.map(corr =>
      this.interpretCorrelation(corr)
    );
    
    return {
      assetCorrelations: this.buildAssetCorrelations(matrix),
      categoryCorrelations: this.buildCategoryCorrelations(matrix),
      correlationMatrix: matrix,
      significantCorrelations: significant,
    };
  }
  
  private calculateCorrelationMatrix(
    pricesByAsset: Map<string, number[]>
  ): CorrelationMatrix {
    // Use scipy.stats.pearsonr or similar
    // Calculate pairwise correlations
    // Return correlation matrix
  }
}
```

### 3. Insight Generation Layer

Generates structured and natural language insights:

```typescript
class NaturalLanguageInsightGeneratorImpl 
  implements NaturalLanguageInsightGenerator {
  
  constructor(
    private llmClient: LLMClient,
    private promptBuilder: PromptBuilder,
    private validator: InsightValidator,
    private constraints: OutputConstraints
  ) {}
  
  async generateInsights(
    structuredInsights: StructuredInsight[],
    context: AIAnalysisInput
  ): Promise<NaturalLanguageInsight[]> {
    const nlInsights: NaturalLanguageInsight[] = [];
    
    for (const structured of structuredInsights) {
      // Build prompt
      const prompt = this.promptBuilder.buildNLGPrompt(structured, context);
      
      // Generate with LLM
      const rawOutput = await this.llmClient.generate(prompt);
      
      // Apply constraints
      const constrained = this.constraints.applyConstraints(rawOutput);
      
      // Validate
      const validation = await this.validator.validateInsight(
        {
          id: `nl-${structured.id}`,
          structuredInsightId: structured.id,
          text: constrained,
          explanation: this.buildExplanation(structured),
          sources: structured.sources,
          confidence: structured.confidence,
          timestamp: new Date(),
        },
        context
      );
      
      if (validation.isValid && validation.confidence > 0.7) {
        nlInsights.push({
          id: `nl-${structured.id}`,
          structuredInsightId: structured.id,
          text: constrained,
          explanation: this.buildExplanation(structured),
          sources: structured.sources,
          confidence: validation.confidence,
          timestamp: new Date(),
        });
      }
    }
    
    return nlInsights;
  }
}
```

### 4. Validation Layer

Validates AI outputs:

```typescript
class InsightValidatorImpl implements InsightValidator {
  async validateInsight(
    insight: NaturalLanguageInsight,
    sourceData: AIAnalysisInput
  ): Promise<ValidationResult> {
    const checks = await Promise.all([
      this.checkDataReferences(insight, sourceData),
      this.checkNumericalAccuracy(insight, sourceData),
      this.checkTemporalAccuracy(insight, sourceData),
      this.checkPredictiveLanguage(insight),
      this.checkLogicalConsistency(insight, sourceData),
    ]);
    
    return {
      isValid: checks.every(c => c.passed),
      checks,
      confidence: this.calculateConfidence(checks),
    };
  }
  
  private async checkPredictiveLanguage(
    insight: NaturalLanguageInsight
  ): Promise<ValidationCheck> {
    const patterns = [
      /will (?:continue|grow|increase)/i,
      /is going to/i,
      /should (?:buy|sell)/i,
    ];
    
    const hasPredictive = patterns.some(p => p.test(insight.text));
    
    return {
      passed: !hasPredictive,
      name: 'predictive_language',
      issues: hasPredictive ? ['Contains predictive language'] : [],
    };
  }
}
```

## LLM Integration

### Using OpenAI

```typescript
class OpenAILLMClient implements LLMClient {
  constructor(private client: OpenAI) {}
  
  async generate(prompt: LLMPrompt): Promise<string> {
    const response = await this.client.chat.completions.create({
      model: 'gpt-4',
      messages: [
        { role: 'system', content: prompt.system },
        { role: 'user', content: this.buildUserMessage(prompt) },
      ],
      temperature: 0.3, // Lower temperature for more deterministic output
      max_tokens: 500,
    });
    
    return response.choices[0].message.content || '';
  }
}
```

### Using Anthropic Claude

```typescript
class ClaudeLLMClient implements LLMClient {
  constructor(private client: Anthropic) {}
  
  async generate(prompt: LLMPrompt): Promise<string> {
    const response = await this.client.messages.create({
      model: 'claude-3-opus-20240229',
      max_tokens: 500,
      temperature: 0.3,
      system: prompt.system,
      messages: [
        { role: 'user', content: this.buildUserMessage(prompt) },
      ],
    });
    
    return response.content[0].text;
  }
}
```

## Example Usage

```typescript
// Initialize services
const dataCollector = new DataCollector(
  portfolioRepository,
  valuationRepository,
  priceRepository
);

const correlationAnalyzer = new CorrelationAnalyzerImpl();
const riskAnalyzer = new RiskAnalyzerImpl();
const insightGenerator = new StructuredInsightGeneratorImpl();
const nlGenerator = new NaturalLanguageInsightGeneratorImpl(
  llmClient,
  promptBuilder,
  validator,
  constraints
);

const aiService = new AIServiceImpl(
  dataCollector,
  correlationAnalyzer,
  riskAnalyzer,
  insightGenerator,
  nlGenerator
);

// Analyze portfolio
const input = await dataCollector.collectPortfolioData(
  portfolioId,
  dateRange
);

const output = await aiService.analyzePortfolio(input);

// Access insights
console.log('Structured Insights:', output.structuredInsights);
console.log('Natural Language Insights:', output.naturalLanguageInsights);
console.log('Correlations:', output.correlations);
console.log('Risk Analysis:', output.riskAnalysis);
```

## Safety Measures

### 1. Input Validation

```typescript
function validateInput(input: AIAnalysisInput): void {
  if (input.portfolio.assets.length === 0) {
    throw new Error('Portfolio must have assets');
  }
  
  if (input.dataQuality.score < 0.5) {
    throw new Error('Data quality too low for analysis');
  }
  
  if (input.dataCompleteness < 0.7) {
    throw new Error('Insufficient data for analysis');
  }
}
```

### 2. Output Validation

```typescript
async function validateOutput(
  output: AIAnalysisOutput
): Promise<boolean> {
  // Check all insights are validated
  const allValid = output.naturalLanguageInsights.every(
    insight => insight.confidence > 0.7
  );
  
  // Check no predictive language
  const noPredictive = output.naturalLanguageInsights.every(
    insight => !containsPredictiveLanguage(insight.text)
  );
  
  return allValid && noPredictive;
}
```

### 3. Monitoring

```typescript
class AIMonitor {
  trackInsightGeneration(insight: NaturalLanguageInsight): void {
    // Track confidence scores
    this.metrics.record('ai.insight.confidence', insight.confidence);
    
    // Track validation results
    this.metrics.record('ai.insight.validated', 1);
  }
  
  trackValidationFailure(reason: string): void {
    this.metrics.record('ai.validation.failure', 1, { reason });
  }
}
```

## Testing

### Unit Tests

```typescript
describe('InsightValidator', () => {
  it('should reject insights with predictive language', async () => {
    const insight = {
      text: 'Your portfolio will continue to grow',
      // ...
    };
    
    const result = await validator.validateInsight(insight, mockData);
    
    expect(result.isValid).toBe(false);
    expect(result.checks.some(c => c.name === 'predictive_language')).toBe(true);
  });
});
```

### Integration Tests

```typescript
describe('AIService Integration', () => {
  it('should generate valid insights', async () => {
    const input = createMockInput();
    const output = await aiService.analyzePortfolio(input);
    
    expect(output.naturalLanguageInsights.length).toBeGreaterThan(0);
    expect(output.naturalLanguageInsights.every(
      i => i.confidence > 0.7
    )).toBe(true);
  });
});
```

## Summary

The AI integration provides:

✅ **Advisory Insights**: Based on data, not predictions  
✅ **Explainable**: All insights traceable to source  
✅ **Safe**: Multi-layer validation  
✅ **Transparent**: Clear disclaimers  
✅ **Testable**: Comprehensive test coverage  
