# Domain Model Quick Reference

## Value Objects (Immutable)

| Value Object | Purpose | Key Methods |
|-------------|---------|-------------|
| `Money` | Monetary amount + currency | `add()`, `subtract()`, `multiply()`, `convertTo()` |
| `Price` | Market price + timestamp | `isStale()`, `getAgeMinutes()` |
| `Quantity` | Non-negative quantity | `add()`, `subtract()`, `multiply()` |
| `Currency` | ISO 4217 currency code | `equals()`, `toString()` |
| `AssetIdentifier` | Asset type + symbol | `equals()`, `toString()` |
| `DateRange` | Time period | `contains()`, `overlaps()`, `days()` |

## Entities (Identity + Behavior)

### Asset
- **ID**: `AssetId`
- **Key Methods**: 
  - `addQuantity()`, `removeQuantity()`
  - `updatePrice()`
  - `calculateCurrentValue()`
  - `calculateUnrealizedGainLoss()`
  - `calculateReturnPercentage()`

### Portfolio (Aggregate Root)
- **ID**: `PortfolioId`
- **Key Methods**:
  - `addAsset()`, `removeAsset()`
  - `updateAssetPrice()`
  - `calculateTotalValue()`
  - `createValuationSnapshot()`
  - `getValuationHistory()`

### ValuationSnapshot
- **ID**: `ValuationSnapshotId`
- **Key Methods**:
  - `calculateChange()`
  - `calculatePercentageChange()`

### MarketPrice
- **ID**: `MarketPriceId`
- **Key Methods**:
  - `update()`
  - `isCurrent()`

## Aggregates

### Portfolio Aggregate
- **Root**: `Portfolio`
- **Contains**: `Asset`, `ValuationSnapshot`
- **Boundary**: All assets and snapshots belong to one portfolio

### MarketPrice Aggregate
- **Root**: `MarketPrice`
- **Contains**: `Price`, `AssetIdentifier`
- **Boundary**: Independent price updates

## Domain Services

| Service | Purpose |
|---------|---------|
| `ValuationService` | Calculate portfolio values, create snapshots |
| `PriceUpdateService` | Update market prices, propagate to portfolios |
| `SnapshotService` | Create daily snapshots, manage history |

## Repository Interfaces

| Repository | Methods |
|-----------|---------|
| `PortfolioRepository` | `findById()`, `findByOwner()`, `save()`, `delete()` |
| `MarketPriceRepository` | `findByIdentifier()`, `save()`, `findHistoricalPrices()` |
| `ValuationSnapshotRepository` | `findByPortfolio()`, `findByPortfolioAndDateRange()`, `save()` |

## Domain Events

| Event | When |
|------|------|
| `AssetPriceUpdated` | Asset price changes |
| `PortfolioValuationSnapshotCreated` | New snapshot created |
| `AssetAddedToPortfolio` | Asset added to portfolio |

## Common Patterns

### Creating Value Objects
```typescript
const money = Money.create(100.50, Currency.create('USD'));
const quantity = Quantity.create(10);
const price = Price.createNow(money);
```

### Creating Entities
```typescript
const asset = Asset.create(
  AssetId.generate(),
  AssetIdentifier.create(AssetType.STOCK, 'AAPL'),
  Quantity.create(10),
  Money.create(150.00, Currency.create('USD')),
  new Date()
);
```

### Creating Aggregates
```typescript
const portfolio = Portfolio.create(
  PortfolioId.generate(),
  'My Portfolio',
  Currency.create('USD'),
  UserId.create('user-123')
);
```

### Calculating Values
```typescript
// Asset value
const value = asset.calculateCurrentValue();

// Portfolio value
const total = portfolio.calculateTotalValue(currency, exchangeRates);

// Gain/loss
const gainLoss = asset.calculateUnrealizedGainLoss();
```

## File Locations

```
services/api/src/domain/
├── value-objects/
│   ├── Money.ts
│   ├── Price.ts
│   ├── Quantity.ts
│   ├── Currency.ts
│   ├── AssetIdentifier.ts
│   └── DateRange.ts
├── entities/
│   ├── Asset.ts
│   ├── Portfolio.ts (aggregate)
│   ├── ValuationSnapshot.ts
│   └── MarketPrice.ts
├── repositories/
│   ├── PortfolioRepository.ts
│   ├── MarketPriceRepository.ts
│   └── ValuationSnapshotRepository.ts
├── services/
│   ├── ValuationService.ts
│   ├── PriceUpdateService.ts
│   └── SnapshotService.ts
└── events/
    ├── AssetPriceUpdated.ts
    ├── PortfolioValuationSnapshotCreated.ts
    └── AssetAddedToPortfolio.ts
```
