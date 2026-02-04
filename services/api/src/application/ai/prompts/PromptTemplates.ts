/**
 * System prompt template for LLM
 */
export const SYSTEM_PROMPT = `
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

/**
 * Few-shot examples for LLM
 */
export const FEW_SHOT_EXAMPLES = `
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

/**
 * Correlation analysis prompt template
 */
export const CORRELATION_PROMPT_TEMPLATE = `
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

/**
 * Risk analysis prompt template
 */
export const RISK_PROMPT_TEMPLATE = `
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

/**
 * Trend analysis prompt template
 */
export const TREND_PROMPT_TEMPLATE = `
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
