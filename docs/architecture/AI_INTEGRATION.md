# AI Integration Architecture

## Overview

This document outlines the AI integration for the personal finance application. The AI system provides advisory insights, correlation analysis, and risk assessment based on historical data. All outputs are explainable and advisory (not predictive investment advice).

## Core Principles

1. **Advisory Only**: AI provides insights, not investment predictions
2. **Explainable**: All insights must be traceable to source data
3. **Data-Driven**: Based on historical data, not speculation
4. **Transparent**: Users understand how insights are generated
5. **Safe**: Prevent hallucinations and ensure accuracy

---

## AI Pipeline Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Data Collection Layer                     │
├─────────────────────────────────────────────────────────────┤
│  Portfolio Data  │  Price History  │  Valuation Snapshots   │
└────────┬─────────┴────────┬─────────┴───────────┬──────────┘
         │                  │                       │
         └──────────────────┴───────────────────────┘
                            │
         ┌──────────────────┴───────────────────────┐
         │         Data Preprocessing Layer           │
         ├───────────────────────────────────────────┤
         │  • Normalize data                          │
         │  • Calculate features                     │
         │  • Aggregate time-series                  │
         │  • Create correlation matrices            │
         └──────────────────┬─────────────────────────┘
                            │
         ┌──────────────────┴─────────────────────────┐
         │           Analysis Engine Layer              │
         ├──────────────┬──────────────┬──────────────┤
         │ Correlation  │ Risk          │ Pattern      │
         │ Analysis     │ Analysis      │ Detection    │
         └──────┬───────┴──────┬────────┴──────┬───────┘
                │              │               │
         ┌──────┴──────────────┴───────────────┴───────┐
         │         Insight Generation Layer             │
         ├─────────────────────────────────────────────┤
         │  • Structured insights (ML models)          │
         │  • Natural language insights (LLM)         │
         │  • Validation & fact-checking               │
         └──────────────────┬───────────────────────────┘
                            │
         ┌──────────────────┴───────────────────────────┐
         │            Output Layer                        │
         ├───────────────────────────────────────────────┤
         │  • Structured insights (JSON)                │
         │  • Natural language insights (text)           │
         │  • Explanations & source references           │
         └───────────────────────────────────────────────┘
```

---

## Service Architecture

```
AI Service
├── Data Collection
│   ├── PortfolioDataCollector
│   ├── PriceHistoryCollector
│   └── ValuationHistoryCollector
│
├── Preprocessing
│   ├── DataNormalizer
│   ├── FeatureCalculator
│   └── CorrelationMatrixBuilder
│
├── Analysis Engines
│   ├── CorrelationAnalyzer (ML)
│   ├── RiskAnalyzer (ML)
│   ├── PatternDetector (ML)
│   └── TrendAnalyzer (ML)
│
├── Insight Generation
│   ├── StructuredInsightGenerator
│   ├── NaturalLanguageInsightGenerator (LLM)
│   └── InsightValidator
│
└── Output Formatting
    ├── InsightFormatter
    └── ExplanationBuilder
```

---

## Data Contracts

### Input Data Contract

```typescript
interface AIAnalysisInput {
  portfolioId: PortfolioId;
  dateRange: DateRange;
  baseCurrency: Currency;
  
  // Portfolio data
  portfolio: {
    id: PortfolioId;
    name: string;
    baseCurrency: Currency;
    assets: AssetSnapshot[];
  };
  
  // Historical data
  valuationHistory: ValuationSnapshot[];
  priceHistory: PriceHistoryEntry[];
  
  // Market data
  marketData: {
    assetPrices: Map<AssetIdentifier, Price[]>;
    exchangeRates: HistoricalExchangeRate[];
  };
  
  // Metadata
  metadata: {
    analysisDate: Date;
    dataQuality: DataQuality;
    dataCompleteness: number; // 0-1
  };
}

interface AssetSnapshot {
  assetId: AssetId;
  identifier: AssetIdentifier;
  quantity: Quantity;
  purchasePrice: Money | null;
  purchaseDate: Date | null;
  currentPrice: Price;
  currentValue: Money;
  category: AssetType;
}

interface PriceHistoryEntry {
  assetId: AssetId;
  identifier: AssetIdentifier;
  timestamp: Date;
  price: Price;
  value: Money;
}

interface DataQuality {
  score: number; // 0-1
  issues: string[];
  completeness: number; // 0-1
  freshness: number; // 0-1
}
```

### Output Data Contract

```typescript
interface AIAnalysisOutput {
  portfolioId: PortfolioId;
  analysisDate: Date;
  dateRange: DateRange;
  
  // Structured insights
  structuredInsights: StructuredInsight[];
  
  // Natural language insights
  naturalLanguageInsights: NaturalLanguageInsight[];
  
  // Correlation analysis
  correlations: CorrelationAnalysis;
  
  // Risk analysis
  riskAnalysis: RiskAnalysis;
  
  // Metadata
  metadata: {
    confidence: number; // 0-1
    dataQuality: DataQuality;
    sources: DataSource[];
    disclaimer: string;
  };
}

interface StructuredInsight {
  id: string;
  type: InsightType;
  category: InsightCategory;
  severity: InsightSeverity;
  title: string;
  description: string;
  data: Record<string, unknown>; // Structured data
  sources: DataSource[];
  confidence: number; // 0-1
  timestamp: Date;
}

enum InsightType {
  CORRELATION = 'correlation',
  RISK = 'risk',
  CONCENTRATION = 'concentration',
  DIVERSIFICATION = 'diversification',
  TREND = 'trend',
  ANOMALY = 'anomaly',
}

enum InsightCategory {
  ASSET_CLASS = 'asset_class',
  CURRENCY = 'currency',
  TIME_PERIOD = 'time_period',
  RISK_LEVEL = 'risk_level',
}

enum InsightSeverity {
  INFO = 'info',
  WARNING = 'warning',
  CRITICAL = 'critical',
}

interface NaturalLanguageInsight {
  id: string;
  structuredInsightId: string; // Links to structured insight
  text: string; // Natural language description
  explanation: string; // How the insight was derived
  sources: DataSource[];
  confidence: number;
  timestamp: Date;
}

interface CorrelationAnalysis {
  assetCorrelations: AssetCorrelation[];
  categoryCorrelations: CategoryCorrelation[];
  correlationMatrix: CorrelationMatrix;
  significantCorrelations: SignificantCorrelation[];
}

interface AssetCorrelation {
  asset1: AssetIdentifier;
  asset2: AssetIdentifier;
  correlation: number; // -1 to 1
  pValue: number; // Statistical significance
  period: DateRange;
  interpretation: string;
}

interface CategoryCorrelation {
  category1: AssetType;
  category2: AssetType;
  correlation: number;
  pValue: number;
  interpretation: string;
}

interface CorrelationMatrix {
  assets: AssetIdentifier[];
  matrix: number[][]; // Correlation coefficients
}

interface SignificantCorrelation {
  asset1: AssetIdentifier;
  asset2: AssetIdentifier;
  correlation: number;
  strength: 'weak' | 'moderate' | 'strong';
  direction: 'positive' | 'negative';
  interpretation: string;
}

interface RiskAnalysis {
  overallRisk: RiskLevel;
  riskScore: number; // 0-100
  riskFactors: RiskFactor[];
  concentrationRisk: ConcentrationRisk;
  diversificationScore: number; // 0-1
  recommendations: RiskRecommendation[];
}

enum RiskLevel {
  LOW = 'low',
  MODERATE = 'moderate',
  HIGH = 'high',
  VERY_HIGH = 'very_high',
}

interface RiskFactor {
  type: RiskFactorType;
  description: string;
  impact: 'low' | 'medium' | 'high';
  evidence: string[];
}

enum RiskFactorType {
  CONCENTRATION = 'concentration',
  VOLATILITY = 'volatility',
  CURRENCY = 'currency',
  LIQUIDITY = 'liquidity',
  CORRELATION = 'correlation',
}

interface ConcentrationRisk {
  assetConcentration: AssetConcentration[];
  categoryConcentration: CategoryConcentration[];
  currencyConcentration: CurrencyConcentration[];
  maxSingleAssetPercentage: number;
  maxCategoryPercentage: number;
}

interface AssetConcentration {
  asset: AssetIdentifier;
  percentage: number;
  riskLevel: RiskLevel;
}

interface CategoryConcentration {
  category: AssetType;
  percentage: number;
  riskLevel: RiskLevel;
}

interface CurrencyConcentration {
  currency: Currency;
  percentage: number;
  riskLevel: RiskLevel;
}

interface RiskRecommendation {
  type: RecommendationType;
  priority: 'low' | 'medium' | 'high';
  description: string;
  rationale: string;
  actionable: boolean;
}

enum RecommendationType {
  DIVERSIFY = 'diversify',
  REDUCE_CONCENTRATION = 'reduce_concentration',
  HEDGE = 'hedge',
  REBALANCE = 'rebalance',
}

interface DataSource {
  type: 'valuation' | 'price' | 'market_data' | 'calculation';
  reference: string;
  timestamp: Date;
  reliability: number; // 0-1
}
```

---

## Prompt Strategies for LLM

### Prompt Structure

```typescript
interface LLMPrompt {
  system: string; // System instructions
  context: string; // Context about the data
  data: string; // Structured data (JSON)
  task: string; // Specific task
  constraints: string; // Constraints and rules
  examples: string; // Few-shot examples
  outputFormat: string; // Expected output format
}
```

### System Prompt Template

```typescript
const SYSTEM_PROMPT = `
You are an AI financial advisor assistant for a personal finance application.
Your role is to provide ADVISORY insights based on historical data analysis.

CRITICAL RULES:
1. You provide ADVISORY insights only, NOT investment predictions or recommendations
2. All insights MUST be based on the provided data
3. You MUST NOT make predictions about future performance
4. You MUST cite specific data points when making observations
5. You MUST use language that is advisory, not predictive
6. If data is insufficient, you MUST state that clearly
7. You MUST avoid financial jargon that could be misunderstood as advice

LANGUAGE GUIDELINES:
- Use "may" or "could" instead of "will" or "should"
- Use "based on historical data" or "historically" when making observations
- Use "appears to" or "suggests" instead of definitive statements
- Always include context about data limitations
- Use clear, simple language accessible to non-experts

OUTPUT REQUIREMENTS:
- Be concise but informative
- Explain the reasoning behind insights
- Reference specific data points
- Include appropriate disclaimers
- Use natural, conversational language
`;
```

### Context Prompt Template

```typescript
function buildContextPrompt(input: AIAnalysisInput): string {
  return `
PORTFOLIO CONTEXT:
- Portfolio: ${input.portfolio.name}
- Base Currency: ${input.portfolio.baseCurrency.code}
- Number of Assets: ${input.portfolio.assets.length}
- Analysis Period: ${input.dateRange.start.toISOString()} to ${input.dateRange.end.toISOString()}
- Data Quality Score: ${input.metadata.dataQuality.score.toFixed(2)}
- Data Completeness: ${(input.metadata.dataCompleteness * 100).toFixed(0)}%

ASSET BREAKDOWN:
${input.portfolio.assets.map(asset => 
  `- ${asset.identifier.symbol} (${asset.identifier.type}): ${asset.currentValue.toString()}`
).join('\n')}

HISTORICAL DATA:
- Valuation Snapshots: ${input.valuationHistory.length} snapshots
- Price History Points: ${input.priceHistory.length} data points
- Date Range: ${input.dateRange.days()} days

DATA LIMITATIONS:
${input.metadata.dataQuality.issues.length > 0 
  ? `- Issues: ${input.metadata.dataQuality.issues.join(', ')}`
  : '- No known data quality issues'
}
`;
}
```

### Task-Specific Prompts

#### Correlation Analysis Prompt

```typescript
const CORRELATION_PROMPT = `
TASK: Analyze correlations between assets in the portfolio and generate natural language insights.

DATA PROVIDED:
- Correlation matrix with coefficients
- Statistical significance (p-values)
- Historical price movements

REQUIREMENTS:
1. Identify significant correlations (p < 0.05)
2. Explain what the correlation means in practical terms
3. Use language like "Gold appears to move in the opposite direction of USD, which may help offset currency volatility"
4. DO NOT predict future correlations
5. Reference specific correlation coefficients and time periods

OUTPUT FORMAT:
{
  "insights": [
    {
      "title": "Brief title",
      "description": "Natural language explanation",
      "correlation": 0.75,
      "assets": ["GOLD", "USD"],
      "interpretation": "What this means for the portfolio"
    }
  ]
}
`;
```

#### Risk Analysis Prompt

```typescript
const RISK_PROMPT = `
TASK: Analyze portfolio risk and generate advisory insights about risk factors.

DATA PROVIDED:
- Asset concentration percentages
- Volatility metrics
- Currency exposure
- Correlation patterns

REQUIREMENTS:
1. Identify risk factors based on data
2. Explain risk in advisory terms (not predictions)
3. Use language like "Your portfolio shows concentration in tech stocks, which may increase volatility"
4. DO NOT predict market crashes or losses
5. Reference specific metrics and percentages

OUTPUT FORMAT:
{
  "insights": [
    {
      "type": "concentration" | "volatility" | "currency" | "correlation",
      "severity": "info" | "warning" | "critical",
      "title": "Brief title",
      "description": "Natural language explanation",
      "metrics": {
        "percentage": 45,
        "threshold": 30
      },
      "interpretation": "What this means for the portfolio"
    }
  ]
}
`;
```

#### Trend Analysis Prompt

```typescript
const TREND_PROMPT = `
TASK: Analyze trends in portfolio value and asset performance.

DATA PROVIDED:
- Historical valuation snapshots
- Price movements over time
- Percentage changes

REQUIREMENTS:
1. Describe trends based on historical data
2. Use language like "Your portfolio value increased 15% over the past month"
3. DO NOT extrapolate or predict future trends
4. Reference specific time periods and percentages
5. Explain what factors may have contributed (based on data)

OUTPUT FORMAT:
{
  "insights": [
    {
      "title": "Brief title",
      "description": "Natural language explanation",
      "trend": "increasing" | "decreasing" | "stable" | "volatile",
      "period": "past week" | "past month" | "past quarter",
      "change": 15.5,
      "factors": ["factor1", "factor2"]
    }
  ]
}
`;
```

### Few-Shot Examples

```typescript
const FEW_SHOT_EXAMPLES = `
EXAMPLE 1 - Correlation Insight:
Input: Correlation coefficient of -0.65 between GOLD and USD over 6 months
Output: "Gold appears to move in the opposite direction of USD in your portfolio. Based on historical data over the past 6 months, this negative correlation (approximately -0.65) suggests that gold may help offset some currency volatility. However, past correlations do not guarantee future relationships."

EXAMPLE 2 - Risk Insight:
Input: 60% of portfolio in tech stocks
Output: "Your portfolio shows significant concentration in technology stocks, representing approximately 60% of total value. This concentration may increase portfolio volatility, as technology stocks historically tend to move together. Consider whether this level of concentration aligns with your risk tolerance."

EXAMPLE 3 - Trend Insight:
Input: Portfolio increased 12% over past month, driven by stock gains
Output: "Based on historical data, your portfolio value increased approximately 12% over the past month. This increase appears to be primarily driven by gains in your stock holdings. Past performance does not indicate future results."

EXAMPLE 4 - What NOT to do:
BAD: "Your portfolio will continue to grow because tech stocks are strong"
GOOD: "Your portfolio has shown growth over the past period, primarily from technology stocks. However, past performance does not guarantee future results."
`;
```

---

## Hallucination Prevention

### Multi-Layer Validation

```typescript
class InsightValidator {
  /**
   * Validate insight against source data
   */
  validateInsight(
    insight: NaturalLanguageInsight,
    sourceData: AIAnalysisInput
  ): ValidationResult {
    const checks = [
      this.checkDataReferences(insight, sourceData),
      this.checkNumericalAccuracy(insight, sourceData),
      this.checkTemporalAccuracy(insight, sourceData),
      this.checkLogicalConsistency(insight, sourceData),
      this.checkPredictiveLanguage(insight),
    ];

    return {
      isValid: checks.every(c => c.passed),
      checks,
      confidence: this.calculateConfidence(checks),
    };
  }

  /**
   * Check if insight references actual data
   */
  private checkDataReferences(
    insight: NaturalLanguageInsight,
    data: AIAnalysisInput
  ): ValidationCheck {
    // Extract mentioned assets, percentages, dates
    const mentionedAssets = this.extractAssetMentions(insight.text);
    const mentionedPercentages = this.extractPercentages(insight.text);
    const mentionedDates = this.extractDates(insight.text);

    // Verify all mentioned assets exist in portfolio
    const validAssets = mentionedAssets.every(asset =>
      data.portfolio.assets.some(a => a.identifier.symbol === asset)
    );

    // Verify percentages are reasonable
    const validPercentages = mentionedPercentages.every(
      pct => pct >= 0 && pct <= 100
    );

    return {
      passed: validAssets && validPercentages,
      name: 'data_references',
      issues: !validAssets ? ['Mentioned assets not in portfolio'] : [],
    };
  }

  /**
   * Check numerical accuracy
   */
  private checkNumericalAccuracy(
    insight: NaturalLanguageInsight,
    data: AIAnalysisInput
  ): ValidationCheck {
    // Extract numbers from insight
    const numbers = this.extractNumbers(insight.text);
    const structuredInsight = this.getStructuredInsight(insight);

    // Compare with structured data
    const matches = numbers.every(num => {
      // Check if number matches structured insight data
      return this.numberMatchesData(num, structuredInsight.data);
    });

    return {
      passed: matches,
      name: 'numerical_accuracy',
      issues: !matches ? ['Numbers in insight do not match source data'] : [],
    };
  }

  /**
   * Check for predictive language
   */
  private checkPredictiveLanguage(
    insight: NaturalLanguageInsight
  ): ValidationCheck {
    const predictivePatterns = [
      /will (?:continue|grow|increase|decrease)/i,
      /is going to/i,
      /will likely/i,
      /should (?:buy|sell|invest)/i,
      /guaranteed/i,
      /certain to/i,
    ];

    const hasPredictiveLanguage = predictivePatterns.some(pattern =>
      pattern.test(insight.text)
    );

    return {
      passed: !hasPredictiveLanguage,
      name: 'predictive_language',
      issues: hasPredictiveLanguage
        ? ['Insight contains predictive language']
        : [],
    };
  }
}
```

### Data Grounding

```typescript
class DataGrounding {
  /**
   * Ground LLM output in source data
   */
  groundInsight(
    llmOutput: string,
    sourceData: AIAnalysisInput
  ): GroundedInsight {
    // Extract claims from LLM output
    const claims = this.extractClaims(llmOutput);

    // For each claim, find supporting data
    const groundedClaims = claims.map(claim => {
      const evidence = this.findEvidence(claim, sourceData);
      return {
        claim,
        evidence,
        confidence: this.calculateConfidence(claim, evidence),
      };
    });

    // Filter out claims without sufficient evidence
    const validClaims = groundedClaims.filter(
      gc => gc.confidence > 0.7 && gc.evidence.length > 0
    );

    return {
      originalText: llmOutput,
      groundedClaims: validClaims,
      sources: this.extractSources(validClaims),
    };
  }

  /**
   * Find evidence for a claim in source data
   */
  private findEvidence(
    claim: string,
    data: AIAnalysisInput
  ): DataEvidence[] {
    const evidence: DataEvidence[] = [];

    // Check correlation data
    if (this.isCorrelationClaim(claim)) {
      const correlation = this.findCorrelation(claim, data);
      if (correlation) {
        evidence.push({
          type: 'correlation',
          value: correlation.correlation,
          source: 'correlation_analysis',
        });
      }
    }

    // Check concentration data
    if (this.isConcentrationClaim(claim)) {
      const concentration = this.findConcentration(claim, data);
      if (concentration) {
        evidence.push({
          type: 'concentration',
          value: concentration.percentage,
          source: 'portfolio_analysis',
        });
      }
    }

    // Check historical data
    if (this.isTrendClaim(claim)) {
      const trend = this.findTrend(claim, data);
      if (trend) {
        evidence.push({
          type: 'trend',
          value: trend.change,
          source: 'valuation_history',
        });
      }
    }

    return evidence;
  }
}
```

### Output Constraints

```typescript
class OutputConstraints {
  /**
   * Apply constraints to LLM output
   */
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

  private removePredictiveLanguage(text: string): string {
    const replacements = [
      [/will continue/g, 'has shown'],
      [/will grow/g, 'has grown'],
      [/is going to/g, 'may'],
      [/should buy/g, 'you might consider'],
      [/guaranteed/g, 'historically'],
    ];

    let result = text;
    for (const [pattern, replacement] of replacements) {
      result = result.replace(pattern, replacement);
    }
    return result;
  }

  private addDisclaimers(text: string): string {
    if (!text.includes('past performance')) {
      text += '\n\nNote: Past performance does not guarantee future results.';
    }
    if (!text.includes('advisory')) {
      text += '\n\nThis is advisory information based on historical data, not investment advice.';
    }
    return text;
  }
}
```

---

## AI Service Interfaces

### Main AI Service

```typescript
interface AIService {
  /**
   * Analyze portfolio and generate insights
   */
  analyzePortfolio(
    input: AIAnalysisInput
  ): Promise<AIAnalysisOutput>;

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
   * Generate natural language insights
   */
  generateInsights(
    structuredInsights: StructuredInsight[],
    context: AIAnalysisInput
  ): Promise<NaturalLanguageInsight[]>;
}
```

### Analysis Engines

```typescript
interface CorrelationAnalyzer {
  calculateCorrelations(
    priceHistory: PriceHistoryEntry[]
  ): Promise<CorrelationAnalysis>;
}

interface RiskAnalyzer {
  analyzeRisk(
    portfolio: Portfolio,
    valuationHistory: ValuationSnapshot[]
  ): Promise<RiskAnalysis>;
}

interface PatternDetector {
  detectPatterns(
    data: AIAnalysisInput
  ): Promise<Pattern[]>;
}
```

---

## Implementation Strategy

### Phase 1: Structured Analysis (ML Models)

1. **Correlation Analysis**
   - Use statistical libraries (scipy, pandas)
   - Calculate Pearson correlation coefficients
   - Statistical significance testing

2. **Risk Analysis**
   - Concentration metrics
   - Volatility calculations
   - Diversification scoring

3. **Pattern Detection**
   - Time-series analysis
   - Trend detection
   - Anomaly detection

### Phase 2: Natural Language Generation (LLM)

1. **Structured-to-NL Conversion**
   - Use structured insights as input
   - LLM generates natural language
   - Validation against source data

2. **Prompt Engineering**
   - System prompts for safety
   - Context-rich prompts
   - Few-shot examples

3. **Output Validation**
   - Multi-layer validation
   - Data grounding
   - Constraint application

### Phase 3: Integration

1. **API Endpoints**
   - REST/GraphQL endpoints
   - Async processing
   - Caching strategy

2. **Real-time Updates**
   - Event-driven updates
   - Incremental analysis
   - Cache invalidation

---

## Safety Measures

### 1. Input Validation
- Verify data completeness
- Check data quality
- Validate date ranges

### 2. Output Validation
- Check against source data
- Verify numerical accuracy
- Remove predictive language

### 3. Disclaimers
- Always include disclaimers
- Clear advisory language
- No investment advice claims

### 4. Monitoring
- Track hallucination rates
- Monitor confidence scores
- Log validation failures

### 5. Human Review (Optional)
- Flag low-confidence insights
- Review critical insights
- User feedback loop

---

## Example Outputs

### Correlation Insight

```
Title: "Gold and USD Show Negative Correlation"
Description: "Based on historical data over the past 6 months, gold appears to move in the opposite direction of USD in your portfolio. The correlation coefficient of approximately -0.65 suggests that gold may help offset some currency volatility. However, past correlations do not guarantee future relationships."
Sources: [correlation_analysis, price_history]
Confidence: 0.85
```

### Risk Insight

```
Title: "Portfolio Concentration in Technology Stocks"
Description: "Your portfolio shows significant concentration in technology stocks, representing approximately 60% of total value. This concentration may increase portfolio volatility, as technology stocks historically tend to move together. Consider whether this level of concentration aligns with your risk tolerance."
Sources: [portfolio_analysis, concentration_calculation]
Confidence: 0.92
Severity: warning
```

### Trend Insight

```
Title: "Portfolio Value Increased Over Past Month"
Description: "Based on historical data, your portfolio value increased approximately 12% over the past month. This increase appears to be primarily driven by gains in your stock holdings. Past performance does not indicate future results."
Sources: [valuation_history, price_history]
Confidence: 0.88
```

---

## Summary

The AI integration provides:

✅ **Advisory Insights**: Based on data, not predictions  
✅ **Explainable**: All insights traceable to source data  
✅ **Safe**: Multi-layer validation prevents hallucinations  
✅ **Transparent**: Clear disclaimers and data references  
✅ **Structured**: Both structured and natural language outputs  
✅ **Validated**: Multiple validation layers ensure accuracy  
