# Valuation Engine Implementation Guide

## Overview

This document provides implementation details and usage examples for the valuation engine.

## Architecture Summary

### Service Structure

```
application/valuation/
├── types.ts                          # Type definitions
├── ValuationEngine.ts                # Main orchestrator interface
├── PortfolioValuationService.ts      # Portfolio calculations
├── GainCalculationService.ts         # Gain calculations
├── PercentageChangeService.ts        # Percentage change calculations
├── ValuationError.ts                 # Custom errors
│
├── providers/
│   ├── MarketPriceProvider.ts        # Price provider interface
│   ├── PriceProviderFactory.ts       # Provider factory
│   ├── ExchangeRateProvider.ts      # Exchange rate interface
│   └── ExchangeRateService.ts       # Currency normalization
│
├── cache/
│   ├── PriceCache.ts                 # Price caching
│   ├── ValuationCache.ts             # Valuation caching
│   └── CacheStrategy.ts              # Cache TTL strategy
│
└── resilience/
    ├── CircuitBreaker.ts             # Circuit breaker pattern
    ├── RetryPolicy.ts                # Retry logic
    └── FallbackHandler.ts            # Fallback strategies
```

## Key Features

### 1. Deterministic Calculations

All calculations use fixed precision to ensure reproducibility:

```typescript
// Example: Fixed precision calculation
function calculateValue(price: number, quantity: number): number {
  const result = price * quantity;
  return Math.round(result * 100) / 100; // 2 decimal places
}
```

### 2. Historical Data Preservation

Historical snapshots are immutable:

```typescript
// Snapshot is created, never modified
const snapshot = ValuationSnapshot.create(
  portfolioId,
  totalValue,
  timestamp,
  assetBreakdown
);

// Attempting to save duplicate snapshot is ignored
await repository.saveSnapshot(snapshot); // Safe, won't overwrite
```

### 3. Multi-Layer Caching

- **L1 (In-Memory)**: Fast access, short TTL (1-5 min)
- **L2 (Redis)**: Distributed cache, longer TTL (1-60 min)
- **Historical**: Long TTL (24 hours) for immutable data

### 4. Resilience Patterns

- **Circuit Breaker**: Prevents cascading failures
- **Retry Policy**: Exponential backoff for transient failures
- **Fallback Handler**: Uses cached/stale data when providers fail

## Usage Examples

### Basic Valuation

```typescript
// Initialize dependencies
const priceProviderFactory = new PriceProviderFactoryImpl();
const exchangeRateService = new ExchangeRateServiceImpl(exchangeRateProvider);
const priceCache = new RedisPriceCache(redisClient);
const valuationCache = new RedisValuationCache(redisClient);

// Create engine
const engine = new ValuationEngineImpl(
  priceProviderFactory,
  exchangeRateService,
  portfolioValuationService,
  gainCalculationService,
  percentageChangeService,
  priceCache,
  valuationCache,
  circuitBreaker,
  retryPolicy,
  fallbackHandler
);

// Calculate portfolio value
const valuation = await engine.calculatePortfolioValue(
  portfolio,
  Currency.create('USD')
);

console.log(`Total Value: ${valuation.totalValue.toString()}`);
console.log(`Asset Count: ${valuation.assetBreakdown.length}`);
```

### Calculate Gains

```typescript
// Calculate daily gain
const dailyGain = await engine.calculateGains(
  portfolio,
  TimePeriod.DAILY,
  Currency.create('USD')
);

console.log(`Daily Gain: ${dailyGain.absoluteGain.toString()}`);
console.log(`Percentage: ${dailyGain.percentageGain.toFixed(2)}%`);

// Calculate weekly gain
const weeklyGain = await engine.calculateGains(
  portfolio,
  TimePeriod.WEEKLY,
  Currency.create('USD')
);
```

### Calculate Percentage Changes

```typescript
// Calculate percentage changes
const changes = await engine.calculatePercentageChanges(
  portfolio,
  TimePeriod.MONTHLY,
  Currency.create('USD')
);

console.log(`Overall Change: ${changes.overallPercentageChange.toFixed(2)}%`);

// Asset-level changes
changes.assetChanges.forEach(change => {
  console.log(`${change.identifier.symbol}: ${change.percentageChange.toFixed(2)}%`);
});

// Category-level changes
changes.categoryChanges.forEach(change => {
  console.log(`${change.category}: ${change.percentageChange.toFixed(2)}%`);
});
```

### Batch Calculations

```typescript
// Calculate multiple portfolios at once
const portfolios = [portfolio1, portfolio2, portfolio3];
const valuations = await engine.batchCalculate(
  portfolios,
  Currency.create('USD')
);

valuations.forEach(valuation => {
  console.log(`Portfolio ${valuation.portfolioId}: ${valuation.totalValue.toString()}`);
});
```

## Error Handling

### Handling Provider Failures

```typescript
try {
  const valuation = await engine.calculatePortfolioValue(
    portfolio,
    Currency.create('USD')
  );
} catch (error) {
  if (error instanceof ValuationError) {
    switch (error.code) {
      case ValuationErrorCode.PRICE_UNAVAILABLE:
        // Use fallback price or cached data
        console.log('Price unavailable, using fallback');
        break;
      case ValuationErrorCode.EXCHANGE_RATE_UNAVAILABLE:
        // Use fallback exchange rate
        console.log('Exchange rate unavailable, using fallback');
        break;
      default:
        console.error('Valuation error:', error.message);
    }
  }
}
```

### Circuit Breaker Usage

```typescript
// Circuit breaker automatically handles failures
const result = await circuitBreaker.execute(
  async () => {
    return await priceProvider.getCurrentPrice(identifier);
  },
  async () => {
    // Fallback when circuit is open
    return await fallbackHandler.getFallbackPrice(identifier);
  }
);
```

### Retry Policy Usage

```typescript
// Automatic retry with exponential backoff
const price = await retryPolicy.execute(
  async () => {
    return await priceProvider.getCurrentPrice(identifier);
  },
  {
    maxRetries: 3,
    initialDelayMs: 1000,
    backoffMultiplier: 2,
  }
);
```

## Caching Strategy

### Price Cache

```typescript
// Prices are cached with asset-type-specific TTLs
const cacheStrategy = new CacheStrategy();

// Stock prices: 1 minute TTL
const stockTTL = cacheStrategy.getPriceCacheTTL(AssetType.STOCK);

// Currency rates: 5 minute TTL
const currencyTTL = cacheStrategy.getPriceCacheTTL(AssetType.CURRENCY);

// Cache price
await priceCache.setPrice(identifier, price, stockTTL);

// Retrieve cached price
const cachedPrice = await priceCache.getPrice(identifier);
```

### Valuation Cache

```typescript
// Valuations cached for 1 minute
const valuationTTL = cacheStrategy.getValuationCacheTTL();

// Cache valuation
await valuationCache.setValuation(
  portfolio.id,
  currency,
  valuation,
  valuationTTL
);

// Retrieve cached valuation
const cached = await valuationCache.getValuation(
  portfolio.id,
  currency,
  new Date()
);
```

## Testing

### Unit Testing

```typescript
describe('ValuationEngine', () => {
  let engine: ValuationEngine;
  let mockPriceProvider: jest.Mocked<MarketPriceProvider>;
  let mockExchangeRateProvider: jest.Mocked<ExchangeRateProvider>;

  beforeEach(() => {
    // Setup mocks
    mockPriceProvider = {
      getCurrentPrice: jest.fn(),
      getCurrentPrices: jest.fn(),
      // ... other methods
    };

    mockExchangeRateProvider = {
      getRate: jest.fn(),
      getAllRates: jest.fn(),
      // ... other methods
    };

    // Create engine with mocks
    engine = new ValuationEngineImpl(
      priceProviderFactory,
      exchangeRateService,
      // ... other dependencies
    );
  });

  it('should calculate portfolio value deterministically', async () => {
    // Arrange
    const portfolio = createTestPortfolio();
    mockPriceProvider.getCurrentPrice.mockResolvedValue(
      Price.createNow(Money.create(100, Currency.create('USD')))
    );
    mockExchangeRateProvider.getAllRates.mockResolvedValue(
      new Map([['USD_USD', 1.0]])
    );

    // Act
    const result1 = await engine.calculatePortfolioValue(
      portfolio,
      Currency.create('USD')
    );
    const result2 = await engine.calculatePortfolioValue(
      portfolio,
      Currency.create('USD')
    );

    // Assert
    expect(result1.totalValue.amount).toBe(result2.totalValue.amount);
  });
});
```

### Integration Testing

```typescript
describe('ValuationEngine Integration', () => {
  it('should handle API failures gracefully', async () => {
    // Mock provider to fail
    mockPriceProvider.getCurrentPrice.mockRejectedValue(
      new Error('API unavailable')
    );

    // Should use fallback
    const result = await engine.calculatePortfolioValue(
      portfolio,
      Currency.create('USD')
    );

    expect(result).toBeDefined();
    expect(fallbackHandler.getFallbackPrice).toHaveBeenCalled();
  });
});
```

## Performance Considerations

### Batch Operations

```typescript
// Fetch prices for multiple assets at once
const identifiers = portfolio.getAllAssets().map(a => a.getIdentifier());
const prices = await priceProvider.getCurrentPrices(identifiers);
// More efficient than individual calls
```

### Cache Warming

```typescript
// Pre-fetch and cache prices for frequently accessed assets
async function warmCache(identifiers: AssetIdentifier[]) {
  const prices = await priceProvider.getCurrentPrices(identifiers);
  for (const [identifier, price] of prices) {
    await priceCache.setPrice(
      identifier,
      price,
      cacheStrategy.getPriceCacheTTL(identifier.type)
    );
  }
}
```

### Parallel Processing

```typescript
// Calculate multiple portfolios in parallel
const valuations = await Promise.all(
  portfolios.map(portfolio =>
    engine.calculatePortfolioValue(portfolio, Currency.create('USD'))
  )
);
```

## Monitoring

### Metrics to Track

- Cache hit/miss rates
- API call counts and latencies
- Circuit breaker state changes
- Retry counts
- Error rates by provider
- Calculation latencies

### Logging

```typescript
// Log important operations
logger.info('Calculating portfolio valuation', {
  portfolioId: portfolio.id.value,
  currency: baseCurrency.code,
  timestamp: new Date(),
});

logger.warn('Using fallback price', {
  identifier: identifier.toString(),
  reason: 'Provider unavailable',
});
```

## Best Practices

1. **Always use base currency**: Normalize all prices before calculation
2. **Cache aggressively**: Reduce API calls with strategic caching
3. **Handle failures gracefully**: Always have fallback strategies
4. **Monitor performance**: Track cache hit rates and API latencies
5. **Test determinism**: Ensure same inputs produce same outputs
6. **Preserve history**: Never overwrite historical snapshots
7. **Use batch operations**: Fetch multiple prices at once when possible

## Summary

The valuation engine provides:

✅ **Deterministic calculations** - Same inputs = same outputs  
✅ **Resilient to failures** - Circuit breaker, retry, fallback  
✅ **Efficient caching** - Multi-layer cache strategy  
✅ **Historical preservation** - Immutable snapshots  
✅ **Testable** - Dependency injection, mockable interfaces  
✅ **Performant** - Batch operations, parallel processing  
✅ **Type-safe** - Full TypeScript support  
