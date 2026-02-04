# Valuation Engine Architecture

## Overview

The valuation engine is responsible for calculating portfolio values, gains, and percentage changes by consuming external market price APIs, normalizing currencies, and providing deterministic, testable calculations.

## Core Principles

1. **Deterministic**: Same inputs always produce same outputs
2. **Testable**: Pure functions, dependency injection, mockable dependencies
3. **Immutable History**: Historical data never overwritten
4. **Reproducible**: Calculations can be re-run with same results
5. **Resilient**: Handles API failures gracefully
6. **Performant**: Strategic caching, efficient calculations

---

## Service Structure

```
Valuation Engine
├── Core Services
│   ├── ValuationEngine (orchestrator)
│   ├── PortfolioValuationService
│   ├── GainCalculationService
│   └── PercentageChangeService
│
├── Price Providers (Adapters)
│   ├── MarketPriceProvider (interface)
│   ├── StockPriceProvider
│   ├── CurrencyPriceProvider
│   ├── CommodityPriceProvider (gold, silver)
│   └── PriceProviderFactory
│
├── Exchange Rate Service
│   ├── ExchangeRateProvider (interface)
│   ├── ExchangeRateService
│   └── ExchangeRateCache
│
├── Caching Layer
│   ├── PriceCache
│   ├── ValuationCache
│   └── CacheStrategy
│
├── Resilience
│   ├── CircuitBreaker
│   ├── RetryPolicy
│   └── FallbackHandler
│
└── Historical Data
    ├── ValuationHistoryRepository
    └── PriceHistoryRepository
```

---

## Core Services

### ValuationEngine (Orchestrator)

Main entry point that coordinates all valuation operations.

**Responsibilities**:
- Orchestrate valuation process
- Coordinate price fetching, normalization, and calculation
- Handle caching and error recovery
- Ensure determinism and reproducibility

**Method Signatures**:

```typescript
interface ValuationEngine {
  /**
   * Calculate current portfolio value
   * @param portfolio - Portfolio to value
   * @param baseCurrency - Target currency for valuation
   * @param timestamp - Optional timestamp for historical valuation
   * @returns Portfolio valuation result
   */
  calculatePortfolioValue(
    portfolio: Portfolio,
    baseCurrency: Currency,
    timestamp?: Date
  ): Promise<PortfolioValuation>;

  /**
   * Calculate gains over a time period
   * @param portfolio - Portfolio to analyze
   * @param period - Time period (daily, weekly, monthly)
   * @param baseCurrency - Target currency
   * @returns Gain calculation result
   */
  calculateGains(
    portfolio: Portfolio,
    period: TimePeriod,
    baseCurrency: Currency
  ): Promise<GainCalculation>;

  /**
   * Calculate percentage changes
   * @param portfolio - Portfolio to analyze
   * @param period - Time period
   * @param baseCurrency - Target currency
   * @returns Percentage change breakdown
   */
  calculatePercentageChanges(
    portfolio: Portfolio,
    period: TimePeriod,
    baseCurrency: Currency
  ): Promise<PercentageChangeResult>;

  /**
   * Batch calculate multiple portfolios
   * @param portfolios - Array of portfolios
   * @param baseCurrency - Target currency
   * @returns Array of valuations
   */
  batchCalculate(
    portfolios: Portfolio[],
    baseCurrency: Currency
  ): Promise<PortfolioValuation[]>;
}
```

### PortfolioValuationService

Handles portfolio-level valuation calculations.

**Method Signatures**:

```typescript
interface PortfolioValuationService {
  /**
   * Calculate total portfolio value
   * @param assets - Assets in portfolio
   * @param baseCurrency - Target currency
   * @param prices - Current prices for assets
   * @param exchangeRates - Exchange rates for currency conversion
   * @returns Total value in base currency
   */
  calculateTotalValue(
    assets: Asset[],
    baseCurrency: Currency,
    prices: Map<AssetIdentifier, Price>,
    exchangeRates: Map<string, number>
  ): Money;

  /**
   * Calculate value breakdown by asset
   * @param assets - Assets in portfolio
   * @param baseCurrency - Target currency
   * @param prices - Current prices
   * @param exchangeRates - Exchange rates
   * @returns Asset-level valuation breakdown
   */
  calculateAssetBreakdown(
    assets: Asset[],
    baseCurrency: Currency,
    prices: Map<AssetIdentifier, Price>,
    exchangeRates: Map<string, number>
  ): AssetValuationBreakdown[];

  /**
   * Calculate value breakdown by category
   * @param assets - Assets in portfolio
   * @param baseCurrency - Target currency
   * @param prices - Current prices
   * @param exchangeRates - Exchange rates
   * @returns Category-level valuation breakdown
   */
  calculateCategoryBreakdown(
    assets: Asset[],
    baseCurrency: Currency,
    prices: Map<AssetIdentifier, Price>,
    exchangeRates: Map<string, number>
  ): CategoryValuationBreakdown[];
}
```

### GainCalculationService

Calculates gains over different time periods.

**Method Signatures**:

```typescript
interface GainCalculationService {
  /**
   * Calculate daily gain
   * @param portfolio - Portfolio to analyze
   * @param baseCurrency - Target currency
   * @param date - Specific date (defaults to today)
   * @returns Daily gain calculation
   */
  calculateDailyGain(
    portfolio: Portfolio,
    baseCurrency: Currency,
    date?: Date
  ): Promise<GainCalculation>;

  /**
   * Calculate weekly gain
   * @param portfolio - Portfolio to analyze
   * @param baseCurrency - Target currency
   * @param weekEndDate - End date of week (defaults to today)
   * @returns Weekly gain calculation
   */
  calculateWeeklyGain(
    portfolio: Portfolio,
    baseCurrency: Currency,
    weekEndDate?: Date
  ): Promise<GainCalculation>;

  /**
   * Calculate monthly gain
   * @param portfolio - Portfolio to analyze
   * @param baseCurrency - Target currency
   * @param monthEndDate - End date of month (defaults to today)
   * @returns Monthly gain calculation
   */
  calculateMonthlyGain(
    portfolio: Portfolio,
    baseCurrency: Currency,
    monthEndDate?: Date
  ): Promise<GainCalculation>;

  /**
   * Calculate gain for custom period
   * @param portfolio - Portfolio to analyze
   * @param startDate - Start date
   * @param endDate - End date
   * @param baseCurrency - Target currency
   * @returns Gain calculation for period
   */
  calculateGainForPeriod(
    portfolio: Portfolio,
    startDate: Date,
    endDate: Date,
    baseCurrency: Currency
  ): Promise<GainCalculation>;
}
```

### PercentageChangeService

Calculates percentage changes per asset and category.

**Method Signatures**:

```typescript
interface PercentageChangeService {
  /**
   * Calculate percentage change per asset
   * @param portfolio - Portfolio to analyze
   * @param period - Time period
   * @param baseCurrency - Target currency
   * @returns Percentage changes per asset
   */
  calculateAssetPercentageChanges(
    portfolio: Portfolio,
    period: TimePeriod,
    baseCurrency: Currency
  ): Promise<AssetPercentageChange[]>;

  /**
   * Calculate percentage change per category
   * @param portfolio - Portfolio to analyze
   * @param period - Time period
   * @param baseCurrency - Target currency
   * @returns Percentage changes per category
   */
  calculateCategoryPercentageChanges(
    portfolio: Portfolio,
    period: TimePeriod,
    baseCurrency: Currency
  ): Promise<CategoryPercentageChange[]>;

  /**
   * Calculate overall portfolio percentage change
   * @param portfolio - Portfolio to analyze
   * @param period - Time period
   * @param baseCurrency - Target currency
   * @returns Overall percentage change
   */
  calculatePortfolioPercentageChange(
    portfolio: Portfolio,
    period: TimePeriod,
    baseCurrency: Currency
  ): Promise<number>;
}
```

---

## Price Provider Interfaces

### MarketPriceProvider

Abstract interface for fetching market prices.

```typescript
interface MarketPriceProvider {
  /**
   * Fetch current price for an asset
   * @param identifier - Asset identifier
   * @returns Current price or null if not found
   */
  getCurrentPrice(identifier: AssetIdentifier): Promise<Price | null>;

  /**
   * Fetch prices for multiple assets
   * @param identifiers - Array of asset identifiers
   * @returns Map of identifier to price
   */
  getCurrentPrices(
    identifiers: AssetIdentifier[]
  ): Promise<Map<AssetIdentifier, Price>>;

  /**
   * Fetch historical price
   * @param identifier - Asset identifier
   * @param date - Date for historical price
   * @returns Historical price or null
   */
  getHistoricalPrice(
    identifier: AssetIdentifier,
    date: Date
  ): Promise<Price | null>;

  /**
   * Fetch historical prices for date range
   * @param identifier - Asset identifier
   * @param dateRange - Date range
   * @returns Array of historical prices
   */
  getHistoricalPrices(
    identifier: AssetIdentifier,
    dateRange: DateRange
  ): Promise<Price[]>;

  /**
   * Get provider name for logging/monitoring
   */
  getName(): string;

  /**
   * Check if provider supports asset type
   */
  supports(assetType: AssetType): boolean;
}
```

### PriceProviderFactory

Factory for creating appropriate price providers.

```typescript
interface PriceProviderFactory {
  /**
   * Get provider for asset type
   * @param assetType - Asset type
   * @returns Appropriate price provider
   */
  getProvider(assetType: AssetType): MarketPriceProvider;

  /**
   * Get all providers
   * @returns Array of all providers
   */
  getAllProviders(): MarketPriceProvider[];

  /**
   * Register a provider
   * @param assetType - Asset type
   * @param provider - Price provider
   */
  registerProvider(
    assetType: AssetType,
    provider: MarketPriceProvider
  ): void;
}
```

---

## Exchange Rate Service

### ExchangeRateProvider

Interface for fetching exchange rates.

```typescript
interface ExchangeRateProvider {
  /**
   * Get exchange rate between two currencies
   * @param from - Source currency
   * @param to - Target currency
   * @param date - Optional date for historical rate
   * @returns Exchange rate
   */
  getRate(
    from: Currency,
    to: Currency,
    date?: Date
  ): Promise<number>;

  /**
   * Get all exchange rates for a base currency
   * @param baseCurrency - Base currency
   * @param date - Optional date for historical rates
   * @returns Map of currency pair to rate
   */
  getAllRates(
    baseCurrency: Currency,
    date?: Date
  ): Promise<Map<string, number>>;

  /**
   * Get historical exchange rates
   * @param from - Source currency
   * @param to - Target currency
   * @param dateRange - Date range
   * @returns Array of historical rates
   */
  getHistoricalRates(
    from: Currency,
    to: Currency,
    dateRange: DateRange
  ): Promise<HistoricalExchangeRate[]>;
}
```

### ExchangeRateService

Service that normalizes prices to base currency.

```typescript
interface ExchangeRateService {
  /**
   * Normalize price to base currency
   * @param price - Price to normalize
   * @param baseCurrency - Target currency
   * @param date - Optional date for historical rate
   * @returns Normalized price
   */
  normalizePrice(
    price: Price,
    baseCurrency: Currency,
    date?: Date
  ): Promise<Price>;

  /**
   * Normalize multiple prices
   * @param prices - Map of prices to normalize
   * @param baseCurrency - Target currency
   * @param date - Optional date
   * @returns Map of normalized prices
   */
  normalizePrices(
    prices: Map<AssetIdentifier, Price>,
    baseCurrency: Currency,
    date?: Date
  ): Promise<Map<AssetIdentifier, Price>>;
}
```

---

## Caching Strategy

### Cache Layers

1. **Price Cache** (L1 - In-Memory)
   - TTL: 1-5 minutes (configurable per asset type)
   - Key: `price:{assetType}:{symbol}:{timestamp}`
   - Purpose: Reduce API calls for frequently accessed prices

2. **Exchange Rate Cache** (L1 - In-Memory)
   - TTL: 5-15 minutes
   - Key: `rate:{from}:{to}:{date}`
   - Purpose: Reduce API calls for exchange rates

3. **Valuation Cache** (L2 - Redis)
   - TTL: 1-5 minutes
   - Key: `valuation:{portfolioId}:{currency}:{timestamp}`
   - Purpose: Cache complete portfolio valuations

4. **Historical Data Cache** (L2 - Redis)
   - TTL: 24 hours (historical data doesn't change)
   - Key: `history:{portfolioId}:{period}:{date}`
   - Purpose: Cache historical calculations

### Cache Interface

```typescript
interface Cache {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttlSeconds: number): Promise<void>;
  delete(key: string): Promise<void>;
  clear(pattern: string): Promise<void>;
}

interface PriceCache extends Cache {
  getPrice(identifier: AssetIdentifier, timestamp?: Date): Promise<Price | null>;
  setPrice(identifier: AssetIdentifier, price: Price, ttlSeconds: number): Promise<void>;
  invalidatePrice(identifier: AssetIdentifier): Promise<void>;
}

interface ValuationCache extends Cache {
  getValuation(
    portfolioId: PortfolioId,
    currency: Currency,
    timestamp: Date
  ): Promise<PortfolioValuation | null>;
  setValuation(
    portfolioId: PortfolioId,
    currency: Currency,
    valuation: PortfolioValuation,
    ttlSeconds: number
  ): Promise<void>;
}
```

### Cache Strategy

```typescript
class CacheStrategy {
  /**
   * Get TTL for price cache based on asset type
   */
  getPriceCacheTTL(assetType: AssetType): number {
    const ttlMap = {
      [AssetType.STOCK]: 60,        // 1 minute
      [AssetType.CURRENCY]: 300,    // 5 minutes
      [AssetType.GOLD]: 300,        // 5 minutes
      [AssetType.SILVER]: 300,      // 5 minutes
      [AssetType.CASH]: 3600,       // 1 hour (static)
    };
    return ttlMap[assetType] || 60;
  }

  /**
   * Get TTL for exchange rate cache
   */
  getExchangeRateCacheTTL(): number {
    return 300; // 5 minutes
  }

  /**
   * Get TTL for valuation cache
   */
  getValuationCacheTTL(): number {
    return 60; // 1 minute
  }

  /**
   * Determine if cache should be used
   */
  shouldUseCache(operation: string, timestamp?: Date): boolean {
    // Don't cache historical queries older than 1 day
    if (timestamp && this.isOlderThan(timestamp, 1)) {
      return false;
    }
    return true;
  }
}
```

---

## Error Handling & Resilience

### Circuit Breaker Pattern

```typescript
interface CircuitBreaker {
  /**
   * Execute operation with circuit breaker protection
   */
  execute<T>(
    operation: () => Promise<T>,
    fallback?: () => Promise<T>
  ): Promise<T>;

  /**
   * Get circuit state
   */
  getState(): CircuitState;
}

enum CircuitState {
  CLOSED = 'closed',      // Normal operation
  OPEN = 'open',          // Failing, reject requests
  HALF_OPEN = 'half_open' // Testing if service recovered
}
```

### Retry Policy

```typescript
interface RetryPolicy {
  /**
   * Execute operation with retry logic
   */
  execute<T>(
    operation: () => Promise<T>,
    options?: RetryOptions
  ): Promise<T>;
}

interface RetryOptions {
  maxRetries?: number;        // Default: 3
  initialDelayMs?: number;    // Default: 1000
  maxDelayMs?: number;        // Default: 10000
  backoffMultiplier?: number; // Default: 2
  retryableErrors?: Error[];  // Errors that should trigger retry
}
```

### Fallback Handler

```typescript
interface FallbackHandler {
  /**
   * Get fallback price when primary provider fails
   */
  getFallbackPrice(
    identifier: AssetIdentifier,
    timestamp?: Date
  ): Promise<Price | null>;

  /**
   * Get fallback exchange rate
   */
  getFallbackExchangeRate(
    from: Currency,
    to: Currency,
    date?: Date
  ): Promise<number | null>;
}
```

### Error Handling Strategy

```typescript
class ValuationErrorHandler {
  /**
   * Handle price provider failure
   */
  async handlePriceProviderFailure(
    identifier: AssetIdentifier,
    error: Error,
    fallbackHandler: FallbackHandler
  ): Promise<Price | null> {
    // 1. Try fallback provider
    const fallbackPrice = await fallbackHandler.getFallbackPrice(identifier);
    if (fallbackPrice) {
      return fallbackPrice;
    }

    // 2. Try cache (might have stale but usable data)
    const cachedPrice = await this.cache.getPrice(identifier);
    if (cachedPrice && !cachedPrice.isStale(60)) { // Accept up to 1 hour stale
      return cachedPrice;
    }

    // 3. Use last known price from database
    const lastPrice = await this.priceHistoryRepository.getLatestPrice(identifier);
    if (lastPrice) {
      return lastPrice;
    }

    // 4. Throw error if no fallback available
    throw new ValuationError(
      `Unable to fetch price for ${identifier.toString()}`,
      'PRICE_UNAVAILABLE',
      { identifier, originalError: error }
    );
  }

  /**
   * Handle exchange rate provider failure
   */
  async handleExchangeRateFailure(
    from: Currency,
    to: Currency,
    error: Error,
    fallbackHandler: FallbackHandler
  ): Promise<number> {
    // Similar fallback chain for exchange rates
    // 1. Fallback provider
    // 2. Cache
    // 3. Database
    // 4. Default rate (1.0 if same currency)
  }
}
```

---

## Historical Data Preservation

### ValuationHistoryRepository

```typescript
interface ValuationHistoryRepository {
  /**
   * Save valuation snapshot (immutable)
   */
  saveSnapshot(snapshot: ValuationSnapshot): Promise<void>;

  /**
   * Get snapshot for specific date
   */
  getSnapshot(
    portfolioId: PortfolioId,
    date: Date
  ): Promise<ValuationSnapshot | null>;

  /**
   * Get snapshots for date range
   */
  getSnapshots(
    portfolioId: PortfolioId,
    dateRange: DateRange
  ): Promise<ValuationSnapshot[]>;

  /**
   * Check if snapshot exists (prevent overwrites)
   */
  snapshotExists(
    portfolioId: PortfolioId,
    date: Date
  ): Promise<boolean>;
}
```

### PriceHistoryRepository

```typescript
interface PriceHistoryRepository {
  /**
   * Save price point (immutable)
   */
  savePricePoint(
    identifier: AssetIdentifier,
    price: Price
  ): Promise<void>;

  /**
   * Get latest price
   */
  getLatestPrice(
    identifier: AssetIdentifier
  ): Promise<Price | null>;

  /**
   * Get price for specific date
   */
  getPriceForDate(
    identifier: AssetIdentifier,
    date: Date
  ): Promise<Price | null>;

  /**
   * Get prices for date range
   */
  getPricesForRange(
    identifier: AssetIdentifier,
    dateRange: DateRange
  ): Promise<Price[]>;
}
```

### Immutability Guarantees

```typescript
class HistoricalDataService {
  /**
   * Save snapshot ensuring immutability
   */
  async saveSnapshot(snapshot: ValuationSnapshot): Promise<void> {
    // Check if snapshot already exists
    const exists = await this.repository.snapshotExists(
      snapshot.portfolioId,
      snapshot.timestamp
    );

    if (exists) {
      // Log warning but don't overwrite
      this.logger.warn(
        `Snapshot already exists for ${snapshot.portfolioId} at ${snapshot.timestamp}`
      );
      return;
    }

    // Save new snapshot
    await this.repository.saveSnapshot(snapshot);
  }

  /**
   * Recalculate historical valuation (deterministic)
   */
  async recalculateHistoricalValuation(
    portfolio: Portfolio,
    date: Date,
    baseCurrency: Currency
  ): Promise<ValuationSnapshot> {
    // Fetch historical prices
    const prices = await this.fetchHistoricalPrices(portfolio, date);

    // Fetch historical exchange rates
    const rates = await this.exchangeRateProvider.getAllRates(
      baseCurrency,
      date
    );

    // Calculate valuation (deterministic)
    const valuation = this.valuationService.calculateTotalValue(
      portfolio.getAllAssets(),
      baseCurrency,
      prices,
      rates
    );

    // Create snapshot
    return ValuationSnapshot.create(
      portfolio.id,
      valuation,
      date,
      this.calculateAssetBreakdown(portfolio, baseCurrency, prices, rates)
    );
  }
}
```

---

## Determinism & Reproducibility

### Deterministic Calculations

```typescript
class DeterministicCalculator {
  /**
   * Calculate with fixed point arithmetic
   */
  calculateValue(
    price: number,
    quantity: number,
    precision: number = 2
  ): number {
    // Use fixed precision to ensure reproducibility
    const result = price * quantity;
    return Math.round(result * Math.pow(10, precision)) / Math.pow(10, precision);
  }

  /**
   * Normalize timestamp to ensure same-day calculations are identical
   */
  normalizeTimestamp(date: Date): Date {
    // Round to start of day for daily calculations
    const normalized = new Date(date);
    normalized.setHours(0, 0, 0, 0);
    return normalized;
  }

  /**
   * Calculate percentage change deterministically
   */
  calculatePercentageChange(
    oldValue: number,
    newValue: number,
    precision: number = 4
  ): number {
    if (oldValue === 0) {
      return 0;
    }
    const change = ((newValue - oldValue) / oldValue) * 100;
    return Math.round(change * Math.pow(10, precision)) / Math.pow(10, precision);
  }
}
```

### Testability

```typescript
// Example test structure
describe('ValuationEngine', () => {
  let engine: ValuationEngine;
  let mockPriceProvider: jest.Mocked<MarketPriceProvider>;
  let mockExchangeRateProvider: jest.Mocked<ExchangeRateProvider>;
  let mockCache: jest.Mocked<PriceCache>;

  beforeEach(() => {
    // Setup mocks
    mockPriceProvider = createMockPriceProvider();
    mockExchangeRateProvider = createMockExchangeRateProvider();
    mockCache = createMockCache();

    // Create engine with injected dependencies
    engine = new ValuationEngine(
      mockPriceProvider,
      mockExchangeRateProvider,
      mockCache,
      // ... other dependencies
    );
  });

  it('should calculate portfolio value deterministically', async () => {
    // Arrange
    const portfolio = createTestPortfolio();
    const baseCurrency = Currency.create('USD');

    // Act
    const result1 = await engine.calculatePortfolioValue(portfolio, baseCurrency);
    const result2 = await engine.calculatePortfolioValue(portfolio, baseCurrency);

    // Assert
    expect(result1.totalValue.amount).toBe(result2.totalValue.amount);
    expect(result1.totalValue.currency).toEqual(result2.totalValue.currency);
  });
});
```

---

## Implementation Example

### ValuationEngine Implementation

```typescript
class ValuationEngineImpl implements ValuationEngine {
  constructor(
    private priceProviderFactory: PriceProviderFactory,
    private exchangeRateService: ExchangeRateService,
    private valuationService: PortfolioValuationService,
    private gainCalculationService: GainCalculationService,
    private percentageChangeService: PercentageChangeService,
    private priceCache: PriceCache,
    private valuationCache: ValuationCache,
    private circuitBreaker: CircuitBreaker,
    private retryPolicy: RetryPolicy,
    private errorHandler: ValuationErrorHandler
  ) {}

  async calculatePortfolioValue(
    portfolio: Portfolio,
    baseCurrency: Currency,
    timestamp?: Date
  ): Promise<PortfolioValuation> {
    // Check cache first
    const cacheKey = this.getCacheKey(portfolio.id, baseCurrency, timestamp);
    const cached = await this.valuationCache.getValuation(
      portfolio.id,
      baseCurrency,
      timestamp || new Date()
    );
    if (cached) {
      return cached;
    }

    // Fetch prices with resilience
    const prices = await this.fetchPricesWithResilience(
      portfolio.getAllAssets(),
      timestamp
    );

    // Normalize prices to base currency
    const normalizedPrices = await this.exchangeRateService.normalizePrices(
      prices,
      baseCurrency,
      timestamp
    );

    // Calculate valuation
    const exchangeRates = await this.exchangeRateService.getAllRates(
      baseCurrency,
      timestamp
    );

    const totalValue = this.valuationService.calculateTotalValue(
      portfolio.getAllAssets(),
      baseCurrency,
      normalizedPrices,
      exchangeRates
    );

    const assetBreakdown = this.valuationService.calculateAssetBreakdown(
      portfolio.getAllAssets(),
      baseCurrency,
      normalizedPrices,
      exchangeRates
    );

    const categoryBreakdown = this.valuationService.calculateCategoryBreakdown(
      portfolio.getAllAssets(),
      baseCurrency,
      normalizedPrices,
      exchangeRates
    );

    const valuation: PortfolioValuation = {
      portfolioId: portfolio.id,
      totalValue,
      assetBreakdown,
      categoryBreakdown,
      timestamp: timestamp || new Date(),
      baseCurrency,
    };

    // Cache result
    await this.valuationCache.setValuation(
      portfolio.id,
      baseCurrency,
      valuation,
      this.getCacheTTL()
    );

    return valuation;
  }

  private async fetchPricesWithResilience(
    assets: Asset[],
    timestamp?: Date
  ): Promise<Map<AssetIdentifier, Price>> {
    const prices = new Map<AssetIdentifier, Price>();

    for (const asset of assets) {
      const identifier = asset.getIdentifier();

      try {
        const price = await this.circuitBreaker.execute(
          async () => {
            return await this.retryPolicy.execute(async () => {
              // Check cache first
              const cached = await this.priceCache.getPrice(identifier, timestamp);
              if (cached) {
                return cached;
              }

              // Fetch from provider
              const provider = this.priceProviderFactory.getProvider(
                identifier.type
              );
              const fetchedPrice = await provider.getCurrentPrice(identifier);

              if (fetchedPrice) {
                // Cache it
                await this.priceCache.setPrice(
                  identifier,
                  fetchedPrice,
                  this.getPriceCacheTTL(identifier.type)
                );
              }

              return fetchedPrice;
            });
          },
          async () => {
            // Fallback
            return await this.errorHandler.handlePriceProviderFailure(
              identifier,
              new Error('Provider failure'),
              this.fallbackHandler
            );
          }
        );

        if (price) {
          prices.set(identifier, price);
        }
      } catch (error) {
        // Log error but continue with other assets
        this.logger.error(`Failed to fetch price for ${identifier}`, error);
      }
    }

    return prices;
  }

  // ... other methods
}
```

---

## Summary

### Key Design Decisions

1. **Service Separation**: Each service has single responsibility
2. **Adapter Pattern**: Price providers abstracted behind interface
3. **Multi-Layer Caching**: In-memory + Redis for different TTLs
4. **Resilience Patterns**: Circuit breaker, retry, fallback
5. **Immutability**: Historical data never overwritten
6. **Determinism**: Fixed precision, normalized timestamps
7. **Testability**: Dependency injection, mockable interfaces

### Benefits

- ✅ **Deterministic**: Same inputs = same outputs
- ✅ **Testable**: Pure functions, dependency injection
- ✅ **Resilient**: Handles API failures gracefully
- ✅ **Performant**: Strategic caching reduces API calls
- ✅ **Maintainable**: Clear separation of concerns
- ✅ **Extensible**: Easy to add new price providers
