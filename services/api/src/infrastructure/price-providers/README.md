# Price Providers

## Implemented Providers

### 1. Altinkaynak Gold Provider

**API**: https://static.altinkaynak.com/Gold

**Supports**:
- Gold (Altın)
- Silver (Gümüş)

**Features**:
- Real-time gold prices in TRY
- Multiple gold types (Has Altın, Külçe, Gram, etc.)
- Caching (1 minute TTL)

**Usage**:
```typescript
const provider = new AltinkaynakGoldProvider();
const price = await provider.getCurrentPrice(
  AssetIdentifier.create(AssetType.GOLD, 'GOLD')
);
```

### 2. Altinkaynak Currency Provider

**API**: https://static.altinkaynak.com/Currency

**Supports**:
- Foreign currencies (USD, EUR, GBP, etc.)

**Features**:
- Real-time currency rates in TRY
- Buy/Sell prices
- Caching (1 minute TTL)

**Usage**:
```typescript
const provider = new AltinkaynakCurrencyProvider();
const price = await provider.getCurrentPrice(
  AssetIdentifier.create(AssetType.CURRENCY, 'USD')
);
```

### 3. TwelveData Provider

**API**: https://api.twelvedata.com/time_series

**Supports**:
- Stocks (AAPL, MSFT, etc.)
- Indices (SPX, DJI, etc.)
- Cryptocurrencies (BTC, ETH, etc.)

**Features**:
- Real-time and historical prices
- Multiple intervals (1min, 1day, etc.)
- OHLC data
- Caching (1 minute TTL)

**API Key**: Configured via `TWELVEDATA_API_KEY` environment variable

**Usage**:
```typescript
const provider = new TwelveDataProvider();
const price = await provider.getCurrentPrice(
  AssetIdentifier.create(AssetType.STOCK, 'AAPL')
);
```

## Provider Factory

The `PriceProviderFactoryImpl` automatically registers providers:

```typescript
const factory = new PriceProviderFactoryImpl();
const provider = factory.getProvider(AssetType.GOLD);
```

## Error Handling

All providers implement:
- Timeout handling (5 seconds)
- Error logging
- Null returns on failure
- Cache fallback

## Rate Limiting

- Altinkaynak: No official rate limits, but cache for 1 minute
- TwelveData: Free tier has rate limits, batch requests are throttled

## Future Enhancements

- [ ] Add more providers as fallbacks
- [ ] Implement retry logic
- [ ] Add circuit breaker pattern
- [ ] Historical data storage
- [ ] Webhook support for price updates
