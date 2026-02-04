# Domain-Driven Design: Financial Asset Valuation System

## Overview

This document defines the domain model for the financial asset valuation system using Domain-Driven Design (DDD) principles. The model emphasizes rich domain objects with behavior, proper aggregate boundaries, and clear separation of concerns.

## Core Domain Concepts

### Bounded Context: Asset Valuation

**Primary Goal**: Track and value financial assets over time with historical preservation.

**Key Concepts**:
- Assets (what we own)
- Market Prices (current value)
- Valuations (calculated worth)
- History (temporal snapshots)

---

## Value Objects

Value objects are immutable, defined by their attributes, and have no identity.

### Money

Represents a monetary amount with currency.

```typescript
class Money {
  private constructor(
    public readonly amount: number,
    public readonly currency: Currency
  ) {
    if (amount < 0) {
      throw new DomainError('Money amount cannot be negative');
    }
    if (!currency) {
      throw new DomainError('Currency is required');
    }
  }

  static create(amount: number, currency: Currency): Money {
    return new Money(amount, currency);
  }

  add(other: Money): Money {
    this.ensureSameCurrency(other);
    return new Money(this.amount + other.amount, this.currency);
  }

  subtract(other: Money): Money {
    this.ensureSameCurrency(other);
    return new Money(this.amount - other.amount, this.currency);
  }

  multiply(factor: number): Money {
    return new Money(this.amount * factor, this.currency);
  }

  convertTo(targetCurrency: Currency, exchangeRate: number): Money {
    return new Money(this.amount * exchangeRate, targetCurrency);
  }

  equals(other: Money): boolean {
    return this.amount === other.amount && this.currency.equals(other.currency);
  }

  private ensureSameCurrency(other: Money): void {
    if (!this.currency.equals(other.currency)) {
      throw new DomainError('Cannot operate on different currencies');
    }
  }
}
```

### Price

Represents a market price at a specific point in time.

```typescript
class Price {
  private constructor(
    public readonly value: Money,
    public readonly timestamp: Date
  ) {
    if (!timestamp || timestamp > new Date()) {
      throw new DomainError('Price timestamp must be valid and not in the future');
    }
  }

  static create(value: Money, timestamp: Date): Price {
    return new Price(value, timestamp);
  }

  isStale(maxAgeMinutes: number): boolean {
    const ageMs = Date.now() - this.timestamp.getTime();
    return ageMs > maxAgeMinutes * 60 * 1000;
  }

  equals(other: Price): boolean {
    return this.value.equals(other.value) && 
           this.timestamp.getTime() === other.timestamp.getTime();
  }
}
```

### AssetIdentifier

Uniquely identifies an asset by type and symbol.

```typescript
class AssetIdentifier {
  private constructor(
    public readonly type: AssetType,
    public readonly symbol: string
  ) {
    if (!symbol || symbol.trim().length === 0) {
      throw new DomainError('Asset symbol is required');
    }
  }

  static create(type: AssetType, symbol: string): AssetIdentifier {
    return new AssetIdentifier(type, symbol.toUpperCase().trim());
  }

  equals(other: AssetIdentifier): boolean {
    return this.type === other.type && this.symbol === other.symbol;
  }

  toString(): string {
    return `${this.type}:${this.symbol}`;
  }
}
```

### Quantity

Represents a non-negative quantity of an asset.

```typescript
class Quantity {
  private constructor(public readonly value: number) {
    if (value < 0) {
      throw new DomainError('Quantity cannot be negative');
    }
    if (!Number.isFinite(value)) {
      throw new DomainError('Quantity must be a finite number');
    }
  }

  static create(value: number): Quantity {
    return new Quantity(value);
  }

  add(other: Quantity): Quantity {
    return new Quantity(this.value + other.value);
  }

  subtract(other: Quantity): Quantity {
    if (other.value > this.value) {
      throw new DomainError('Cannot subtract more than available');
    }
    return new Quantity(this.value - other.value);
  }

  multiply(factor: number): Quantity {
    return new Quantity(this.value * factor);
  }

  equals(other: Quantity): boolean {
    return this.value === other.value;
  }

  isZero(): boolean {
    return this.value === 0;
  }
}
```

### DateRange

Represents a time period.

```typescript
class DateRange {
  private constructor(
    public readonly start: Date,
    public readonly end: Date
  ) {
    if (start >= end) {
      throw new DomainError('Start date must be before end date');
    }
  }

  static create(start: Date, end: Date): DateRange {
    return new DateRange(start, end);
  }

  contains(date: Date): boolean {
    return date >= this.start && date <= this.end;
  }

  overlaps(other: DateRange): boolean {
    return this.start <= other.end && this.end >= other.start;
  }

  days(): number {
    const msPerDay = 24 * 60 * 60 * 1000;
    return Math.ceil((this.end.getTime() - this.start.getTime()) / msPerDay);
  }
}
```

### Currency

Represents a currency code (ISO 4217).

```typescript
class Currency {
  private static readonly VALID_CURRENCIES = new Set([
    'USD', 'EUR', 'GBP', 'JPY', 'CHF', 'CAD', 'AUD', 'NZD', 'TRY'
  ]);

  private constructor(public readonly code: string) {
    if (!Currency.VALID_CURRENCIES.has(code)) {
      throw new DomainError(`Invalid currency code: ${code}`);
    }
  }

  static create(code: string): Currency {
    return new Currency(code.toUpperCase());
  }

  equals(other: Currency): boolean {
    return this.code === other.code;
  }
}
```

### AssetType

Enumeration of supported asset types.

```typescript
enum AssetType {
  CURRENCY = 'currency',
  CASH = 'cash',
  GOLD = 'gold',
  SILVER = 'silver',
  STOCK = 'stock',
  INDEX = 'index'
}
```

---

## Domain Entities

Entities have identity and lifecycle. They contain both data and behavior.

### Asset (Entity)

Represents a user's holding of a specific asset.

```typescript
class Asset {
  private constructor(
    public readonly id: AssetId,
    private identifier: AssetIdentifier,
    private quantity: Quantity,
    private purchasePrice: Money | null,
    private purchaseDate: Date | null,
    private currentPrice: Price | null,
    private createdAt: Date,
    private updatedAt: Date
  ) {}

  static create(
    id: AssetId,
    identifier: AssetIdentifier,
    quantity: Quantity,
    purchasePrice: Money | null = null,
    purchaseDate: Date | null = null
  ): Asset {
    const now = new Date();
    return new Asset(
      id,
      identifier,
      quantity,
      purchasePrice,
      purchaseDate,
      null, // currentPrice
      now,
      now
    );
  }

  // Behavior: Update quantity
  addQuantity(amount: Quantity): void {
    this.quantity = this.quantity.add(amount);
    this.updatedAt = new Date();
  }

  removeQuantity(amount: Quantity): void {
    if (amount.value > this.quantity.value) {
      throw new DomainError('Cannot remove more quantity than available');
    }
    this.quantity = this.quantity.subtract(amount);
    this.updatedAt = new Date();
  }

  // Behavior: Update market price
  updatePrice(price: Price): void {
    if (!this.identifier.type.equals(price.assetIdentifier.type)) {
      throw new DomainError('Price asset type mismatch');
    }
    this.currentPrice = price;
    this.updatedAt = new Date();
  }

  // Behavior: Calculate current value
  calculateCurrentValue(): Money | null {
    if (!this.currentPrice || this.quantity.isZero()) {
      return null;
    }
    return this.currentPrice.value.multiply(this.quantity.value);
  }

  // Behavior: Calculate unrealized gain/loss
  calculateUnrealizedGainLoss(): Money | null {
    if (!this.purchasePrice || !this.currentPrice || this.quantity.isZero()) {
      return null;
    }

    const purchaseValue = this.purchasePrice.multiply(this.quantity.value);
    const currentValue = this.currentPrice.value.multiply(this.quantity.value);
    
    return currentValue.subtract(purchaseValue);
  }

  // Behavior: Calculate return percentage
  calculateReturnPercentage(): number | null {
    if (!this.purchasePrice || !this.currentPrice) {
      return null;
    }

    const gainLoss = this.calculateUnrealizedGainLoss();
    if (!gainLoss) {
      return null;
    }

    const purchaseValue = this.purchasePrice.multiply(this.quantity.value);
    if (purchaseValue.amount === 0) {
      return null;
    }

    return (gainLoss.amount / purchaseValue.amount) * 100;
  }

  // Behavior: Check if price is stale
  isPriceStale(maxAgeMinutes: number = 5): boolean {
    return this.currentPrice?.isStale(maxAgeMinutes) ?? true;
  }

  // Getters
  getQuantity(): Quantity {
    return this.quantity;
  }

  getIdentifier(): AssetIdentifier {
    return this.identifier;
  }

  getCurrentPrice(): Price | null {
    return this.currentPrice;
  }

  getPurchasePrice(): Money | null {
    return this.purchasePrice;
  }

  getPurchaseDate(): Date | null {
    return this.purchaseDate;
  }
}
```

### Portfolio (Aggregate Root)

Portfolio is the aggregate root that manages a collection of assets.

```typescript
class Portfolio {
  private assets: Map<AssetId, Asset> = new Map();
  private valuationHistory: ValuationSnapshot[] = [];

  private constructor(
    public readonly id: PortfolioId,
    private name: string,
    private baseCurrency: Currency,
    private ownerId: UserId,
    private createdAt: Date,
    private updatedAt: Date
  ) {}

  static create(
    id: PortfolioId,
    name: string,
    baseCurrency: Currency,
    ownerId: UserId
  ): Portfolio {
    const now = new Date();
    return new Portfolio(id, name, baseCurrency, ownerId, now, now);
  }

  // Behavior: Add asset to portfolio
  addAsset(asset: Asset): void {
    if (this.assets.has(asset.id)) {
      throw new DomainError('Asset already exists in portfolio');
    }
    this.assets.set(asset.id, asset);
    this.updatedAt = new Date();
  }

  // Behavior: Remove asset from portfolio
  removeAsset(assetId: AssetId): void {
    if (!this.assets.has(assetId)) {
      throw new DomainError('Asset not found in portfolio');
    }
    this.assets.delete(assetId);
    this.updatedAt = new Date();
  }

  // Behavior: Get asset by ID
  getAsset(assetId: AssetId): Asset | null {
    return this.assets.get(assetId) ?? null;
  }

  // Behavior: Update asset price
  updateAssetPrice(assetId: AssetId, price: Price): void {
    const asset = this.assets.get(assetId);
    if (!asset) {
      throw new DomainError('Asset not found in portfolio');
    }
    asset.updatePrice(price);
    this.updatedAt = new Date();
  }

  // Behavior: Calculate total portfolio value
  calculateTotalValue(targetCurrency: Currency, exchangeRates: Map<string, number>): Money {
    let total = Money.create(0, targetCurrency);

    for (const asset of this.assets.values()) {
      const assetValue = asset.calculateCurrentValue();
      if (!assetValue) {
        continue;
      }

      // Convert to target currency if needed
      if (assetValue.currency.equals(targetCurrency)) {
        total = total.add(assetValue);
      } else {
        const rate = exchangeRates.get(`${assetValue.currency.code}_${targetCurrency.code}`);
        if (!rate) {
          throw new DomainError(`Exchange rate not found: ${assetValue.currency.code} to ${targetCurrency.code}`);
        }
        const converted = assetValue.convertTo(targetCurrency, rate);
        total = total.add(converted);
      }
    }

    return total;
  }

  // Behavior: Create valuation snapshot
  createValuationSnapshot(exchangeRates: Map<string, number>): ValuationSnapshot {
    const totalValue = this.calculateTotalValue(this.baseCurrency, exchangeRates);
    const snapshot = ValuationSnapshot.create(
      this.id,
      totalValue,
      new Date(),
      this.getAssetBreakdown(exchangeRates)
    );
    
    this.valuationHistory.push(snapshot);
    this.updatedAt = new Date();
    
    return snapshot;
  }

  // Behavior: Get asset breakdown
  private getAssetBreakdown(exchangeRates: Map<string, number>): AssetValuation[] {
    const breakdown: AssetValuation[] = [];

    for (const asset of this.assets.values()) {
      const value = asset.calculateCurrentValue();
      if (!value) {
        continue;
      }

      let convertedValue = value;
      if (!value.currency.equals(this.baseCurrency)) {
        const rate = exchangeRates.get(`${value.currency.code}_${this.baseCurrency.code}`);
        if (rate) {
          convertedValue = value.convertTo(this.baseCurrency, rate);
        }
      }

      breakdown.push(AssetValuation.create(
        asset.id,
        asset.getIdentifier(),
        asset.getQuantity(),
        convertedValue
      ));
    }

    return breakdown;
  }

  // Behavior: Get valuation history
  getValuationHistory(dateRange?: DateRange): ValuationSnapshot[] {
    if (!dateRange) {
      return [...this.valuationHistory];
    }

    return this.valuationHistory.filter(snapshot => 
      dateRange.contains(snapshot.timestamp)
    );
  }

  // Behavior: Get all assets
  getAllAssets(): Asset[] {
    return Array.from(this.assets.values());
  }

  // Getters
  getName(): string {
    return this.name;
  }

  getBaseCurrency(): Currency {
    return this.baseCurrency;
  }

  getOwnerId(): UserId {
    return this.ownerId;
  }
}
```

### ValuationSnapshot (Entity)

Represents a point-in-time snapshot of portfolio valuation.

```typescript
class ValuationSnapshot {
  private constructor(
    public readonly id: ValuationSnapshotId,
    public readonly portfolioId: PortfolioId,
    public readonly totalValue: Money,
    public readonly timestamp: Date,
    public readonly assetBreakdown: AssetValuation[]
  ) {}

  static create(
    portfolioId: PortfolioId,
    totalValue: Money,
    timestamp: Date,
    assetBreakdown: AssetValuation[]
  ): ValuationSnapshot {
    return new ValuationSnapshot(
      ValuationSnapshotId.generate(),
      portfolioId,
      totalValue,
      timestamp,
      assetBreakdown
    );
  }

  // Behavior: Calculate change from previous snapshot
  calculateChange(previous: ValuationSnapshot): Money {
    if (!previous.totalValue.currency.equals(this.totalValue.currency)) {
      throw new DomainError('Cannot compare valuations in different currencies');
    }
    return this.totalValue.subtract(previous.totalValue);
  }

  // Behavior: Calculate percentage change
  calculatePercentageChange(previous: ValuationSnapshot): number {
    const change = this.calculateChange(previous);
    if (previous.totalValue.amount === 0) {
      return 0;
    }
    return (change.amount / previous.totalValue.amount) * 100;
  }
}
```

### AssetValuation (Value Object)

Represents the valuation of a single asset in a snapshot.

```typescript
class AssetValuation {
  private constructor(
    public readonly assetId: AssetId,
    public readonly identifier: AssetIdentifier,
    public readonly quantity: Quantity,
    public readonly value: Money
  ) {}

  static create(
    assetId: AssetId,
    identifier: AssetIdentifier,
    quantity: Quantity,
    value: Money
  ): AssetValuation {
    return new AssetValuation(assetId, identifier, quantity, value);
  }
}
```

### MarketPrice (Entity)

Represents a market price for an asset at a specific time.

```typescript
class MarketPrice {
  private constructor(
    public readonly id: MarketPriceId,
    private identifier: AssetIdentifier,
    private price: Price,
    private source: string,
    private createdAt: Date
  ) {}

  static create(
    id: MarketPriceId,
    identifier: AssetIdentifier,
    price: Price,
    source: string
  ): MarketPrice {
    return new MarketPrice(id, identifier, price, source, new Date());
  }

  // Behavior: Update price
  update(newPrice: Price): void {
    if (newPrice.timestamp < this.price.timestamp) {
      throw new DomainError('Cannot update to older price');
    }
    this.price = newPrice;
  }

  // Behavior: Check if price is current
  isCurrent(maxAgeMinutes: number): boolean {
    return !this.price.isStale(maxAgeMinutes);
  }

  getPrice(): Price {
    return this.price;
  }

  getIdentifier(): AssetIdentifier {
    return this.identifier;
  }
}
```

---

## Aggregate Roots

### Portfolio Aggregate

**Root**: `Portfolio`

**Entities**:
- `Asset`
- `ValuationSnapshot`

**Value Objects**:
- `AssetValuation`
- `Money`
- `Price`
- `Quantity`
- `AssetIdentifier`

**Invariants**:
1. Portfolio must have a valid owner
2. All assets in portfolio must have valid prices for valuation
3. Valuation snapshots must be chronologically ordered
4. Total portfolio value must equal sum of asset values

**Consistency Boundary**:
- All assets belong to exactly one portfolio
- Valuation snapshots are immutable once created
- Price updates must be applied atomically

### MarketPrice Aggregate

**Root**: `MarketPrice`

**Value Objects**:
- `Price`
- `AssetIdentifier`

**Invariants**:
1. Price must be non-negative
2. Price timestamp cannot be in the future
3. Price must be for valid asset identifier

**Consistency Boundary**:
- Each asset identifier has one current market price
- Historical prices are preserved separately

---

## Domain Services

Domain services contain operations that don't naturally belong to a single entity.

### ValuationService

Calculates portfolio valuations with currency conversion.

```typescript
class ValuationService {
  constructor(
    private exchangeRateProvider: ExchangeRateProvider
  ) {}

  async calculatePortfolioValue(
    portfolio: Portfolio,
    targetCurrency: Currency
  ): Promise<Money> {
    const exchangeRates = await this.exchangeRateProvider.getRates(
      portfolio.getBaseCurrency(),
      targetCurrency
    );

    return portfolio.calculateTotalValue(targetCurrency, exchangeRates);
  }

  async createValuationSnapshot(
    portfolio: Portfolio
  ): Promise<ValuationSnapshot> {
    const exchangeRates = await this.exchangeRateProvider.getAllRates(
      portfolio.getBaseCurrency()
    );

    return portfolio.createValuationSnapshot(exchangeRates);
  }
}
```

### PriceUpdateService

Handles market price updates and propagates to assets.

```typescript
class PriceUpdateService {
  constructor(
    private marketPriceRepository: MarketPriceRepository,
    private portfolioRepository: PortfolioRepository
  ) {}

  async updateMarketPrice(
    identifier: AssetIdentifier,
    newPrice: Price,
    source: string
  ): Promise<void> {
    const existingPrice = await this.marketPriceRepository.findByIdentifier(identifier);
    
    if (existingPrice) {
      existingPrice.update(newPrice);
      await this.marketPriceRepository.save(existingPrice);
    } else {
      const marketPrice = MarketPrice.create(
        MarketPriceId.generate(),
        identifier,
        newPrice,
        source
      );
      await this.marketPriceRepository.save(marketPrice);
    }

    // Propagate to all portfolios containing this asset
    await this.propagatePriceToPortfolios(identifier, newPrice);
  }

  private async propagatePriceToPortfolios(
    identifier: AssetIdentifier,
    price: Price
  ): Promise<void> {
    const portfolios = await this.portfolioRepository.findByAssetIdentifier(identifier);
    
    for (const portfolio of portfolios) {
      const assets = portfolio.getAllAssets().filter(
        asset => asset.getIdentifier().equals(identifier)
      );

      for (const asset of assets) {
        portfolio.updateAssetPrice(asset.id, price);
      }

      await this.portfolioRepository.save(portfolio);
    }
  }
}
```

### SnapshotService

Creates and manages daily valuation snapshots.

```typescript
class SnapshotService {
  constructor(
    private portfolioRepository: PortfolioRepository,
    private valuationService: ValuationService,
    private snapshotRepository: ValuationSnapshotRepository
  ) {}

  async createDailySnapshots(date: Date): Promise<void> {
    const portfolios = await this.portfolioRepository.findAll();
    
    for (const portfolio of portfolios) {
      const snapshot = await this.valuationService.createValuationSnapshot(portfolio);
      await this.snapshotRepository.save(snapshot);
      await this.portfolioRepository.save(portfolio);
    }
  }

  async getValuationHistory(
    portfolioId: PortfolioId,
    dateRange: DateRange
  ): Promise<ValuationSnapshot[]> {
    return await this.snapshotRepository.findByPortfolioAndDateRange(
      portfolioId,
      dateRange
    );
  }
}
```

---

## Repository Interfaces

Repositories abstract data access and belong to the domain layer.

### PortfolioRepository

```typescript
interface PortfolioRepository {
  findById(id: PortfolioId): Promise<Portfolio | null>;
  findByOwner(ownerId: UserId): Promise<Portfolio[]>;
  findByAssetIdentifier(identifier: AssetIdentifier): Promise<Portfolio[]>;
  findAll(): Promise<Portfolio[]>;
  save(portfolio: Portfolio): Promise<void>;
  delete(id: PortfolioId): Promise<void>;
}
```

### MarketPriceRepository

```typescript
interface MarketPriceRepository {
  findById(id: MarketPriceId): Promise<MarketPrice | null>;
  findByIdentifier(identifier: AssetIdentifier): Promise<MarketPrice | null>;
  findAll(): Promise<MarketPrice[]>;
  save(marketPrice: MarketPrice): Promise<void>;
  findHistoricalPrices(
    identifier: AssetIdentifier,
    dateRange: DateRange
  ): Promise<Price[]>;
}
```

### ValuationSnapshotRepository

```typescript
interface ValuationSnapshotRepository {
  findById(id: ValuationSnapshotId): Promise<ValuationSnapshot | null>;
  findByPortfolio(portfolioId: PortfolioId): Promise<ValuationSnapshot[]>;
  findByPortfolioAndDateRange(
    portfolioId: PortfolioId,
    dateRange: DateRange
  ): Promise<ValuationSnapshot[]>;
  save(snapshot: ValuationSnapshot): Promise<void>;
  delete(id: ValuationSnapshotId): Promise<void>;
}
```

---

## Domain Events

Domain events represent something important that happened in the domain.

### AssetPriceUpdated

```typescript
class AssetPriceUpdated implements DomainEvent {
  constructor(
    public readonly assetId: AssetId,
    public readonly portfolioId: PortfolioId,
    public readonly oldPrice: Price | null,
    public readonly newPrice: Price,
    public readonly occurredAt: Date
  ) {}
}
```

### PortfolioValuationSnapshotCreated

```typescript
class PortfolioValuationSnapshotCreated implements DomainEvent {
  constructor(
    public readonly portfolioId: PortfolioId,
    public readonly snapshotId: ValuationSnapshotId,
    public readonly totalValue: Money,
    public readonly occurredAt: Date
  ) {}
}
```

### AssetAddedToPortfolio

```typescript
class AssetAddedToPortfolio implements DomainEvent {
  constructor(
    public readonly portfolioId: PortfolioId,
    public readonly assetId: AssetId,
    public readonly identifier: AssetIdentifier,
    public readonly occurredAt: Date
  ) {}
}
```

---

## Key Design Decisions

### 1. Rich Domain Model

Entities contain behavior, not just data:
- `Asset.calculateCurrentValue()` - encapsulates valuation logic
- `Portfolio.calculateTotalValue()` - handles currency conversion
- `Money.add()` - enforces currency consistency

### 2. Aggregate Boundaries

- **Portfolio Aggregate**: Contains assets and snapshots. Ensures consistency within portfolio.
- **MarketPrice Aggregate**: Separate aggregate to allow independent price updates without locking portfolios.

### 3. Value Objects for Immutability

- `Money`, `Price`, `Quantity` are immutable
- Prevents accidental mutations
- Enables safe sharing

### 4. Domain Services for Cross-Aggregate Operations

- `ValuationService`: Coordinates between Portfolio and ExchangeRateProvider
- `PriceUpdateService`: Updates prices across multiple portfolios
- `SnapshotService`: Manages daily snapshot creation

### 5. Historical Preservation

- `ValuationSnapshot` entities preserve point-in-time state
- Immutable once created
- Enables time-series analysis

---

## Usage Examples

### Creating a Portfolio

```typescript
const portfolio = Portfolio.create(
  PortfolioId.generate(),
  'My Investment Portfolio',
  Currency.create('USD'),
  UserId.create('user-123')
);

const asset = Asset.create(
  AssetId.generate(),
  AssetIdentifier.create(AssetType.STOCK, 'AAPL'),
  Quantity.create(10),
  Money.create(150.00, Currency.create('USD')),
  new Date('2024-01-01')
);

portfolio.addAsset(asset);
```

### Updating Asset Price

```typescript
const newPrice = Price.create(
  Money.create(175.50, Currency.create('USD')),
  new Date()
);

asset.updatePrice(newPrice);
```

### Creating Valuation Snapshot

```typescript
const snapshot = await valuationService.createValuationSnapshot(portfolio);
// Snapshot is automatically added to portfolio's history
```

### Calculating Returns

```typescript
const gainLoss = asset.calculateUnrealizedGainLoss();
const returnPercentage = asset.calculateReturnPercentage();
```

---

## Summary

This domain model follows DDD principles:

✅ **Rich Domain Model**: Entities contain behavior, not just data  
✅ **Value Objects**: Immutable, defined by attributes  
✅ **Aggregate Roots**: Clear boundaries and consistency  
✅ **Domain Services**: Cross-aggregate operations  
✅ **Repository Interfaces**: Abstract data access  
✅ **Domain Events**: Capture important domain occurrences  
✅ **Invariants**: Business rules enforced in domain objects  

The model avoids anemic domain models by placing business logic in domain objects where it naturally belongs, making the code more expressive and maintainable.
