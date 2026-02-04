# Price API Integrations

## Overview

This document describes the external price APIs integrated into the application.

## APIs Used

### 1. Altinkaynak Gold API

**Endpoint**: https://static.altinkaynak.com/Gold

**Purpose**: Gold and silver prices in Turkish Lira (TRY)

**Response Format**: JSON array of gold items

**Example Response**:
```json
[
  {
    "Id": 20,
    "Alis": "6.841,17",
    "Satis": "6.859,56",
    "Kod": "HH",
    "Aciklama": "(0.9999)",
    "MobilAciklama": "Has Altın",
    "GuncellenmeZamani": "22.01.2026 16:39:37",
    "Main": true,
    "Change": -0.45
  }
]
```

**Fields**:
- `Alis`: Buy price (Turkish format: "6.841,17")
- `Satis`: Sell price (used as market price)
- `Kod`: Gold type code (HH=Has Altın, CH=Külçe, etc.)
- `GuncellenmeZamani`: Update timestamp
- `Change`: Percentage change

**Implementation**: `AltinkaynakGoldProvider`

**Caching**: 1 minute TTL

**Rate Limits**: No official limits, but we cache to reduce requests

---

### 2. Altinkaynak Currency API

**Endpoint**: https://static.altinkaynak.com/Currency

**Purpose**: Foreign currency exchange rates in TRY

**Response Format**: JSON array of currency items

**Example Response**:
```json
[
  {
    "Id": 1,
    "Alis": "34.1234",
    "Satis": "34.5678",
    "Kod": "USD",
    "Aciklama": "US Dollar",
    "GuncellenmeZamani": "22.01.2026 16:39:37",
    "Change": 0.12
  }
]
```

**Fields**:
- `Kod`: Currency code (USD, EUR, GBP, etc.)
- `Alis`: Buy rate
- `Satis`: Sell rate (used as market rate)
- `GuncellenmeZamani`: Update timestamp

**Implementation**: `AltinkaynakCurrencyProvider`

**Caching**: 1 minute TTL

**Supported Currencies**: USD, EUR, GBP, JPY, CHF, CAD, AUD, etc.

---

### 3. TwelveData API

**Endpoint**: https://api.twelvedata.com/time_series

**Purpose**: Stock, index, and cryptocurrency prices

**API Key**: `3bc21e9e75ea4c959270d1fe91ed4f97` (configured in code, should be in env)

**Request Parameters**:
- `apikey`: API key
- `symbol`: Asset symbol (AAPL, BTC, etc.)
- `interval`: Time interval (1min, 1day, etc.)
- `outputsize`: Number of data points

**Example Request**:
```
GET https://api.twelvedata.com/time_series?apikey=xxx&symbol=AAPL&interval=1min
```

**Response Format**:
```json
{
  "meta": {
    "symbol": "AAPL",
    "interval": "1min",
    "currency_base": "USD",
    "exchange": "NASDAQ"
  },
  "values": [
    {
      "datetime": "2024-01-22 16:00:00",
      "open": "175.50",
      "high": "176.00",
      "low": "175.00",
      "close": "175.75",
      "volume": "1234567"
    }
  ],
  "status": "ok"
}
```

**Implementation**: `TwelveDataProvider`

**Caching**: 1 minute TTL

**Rate Limits**: 
- Free tier: 8 requests/minute
- We implement batching with delays

**Supported Assets**:
- Stocks: AAPL, MSFT, GOOGL, etc.
- Indices: SPX, DJI, etc.
- Cryptocurrencies: BTC, ETH, etc.

---

## Provider Registration

Providers are automatically registered in `PriceProviderFactoryImpl`:

```typescript
// Gold/Silver
registerProvider(AssetType.GOLD, new AltinkaynakGoldProvider());
registerProvider(AssetType.SILVER, new AltinkaynakGoldProvider());

// Currency
registerProvider(AssetType.CURRENCY, new AltinkaynakCurrencyProvider());

// Stocks/Indices
registerProvider(AssetType.STOCK, new TwelveDataProvider());
registerProvider(AssetType.INDEX, new TwelveDataProvider());
```

## Usage Example

```typescript
import { PriceProviderFactoryImpl } from './infrastructure/price-providers';
import { AssetIdentifier, AssetType } from '@asset-tracker/shared';

const factory = new PriceProviderFactoryImpl();

// Get gold price
const goldProvider = factory.getProvider(AssetType.GOLD);
const goldPrice = await goldProvider.getCurrentPrice(
  AssetIdentifier.create(AssetType.GOLD, 'GOLD')
);

// Get currency rate
const currencyProvider = factory.getProvider(AssetType.CURRENCY);
const usdPrice = await currencyProvider.getCurrentPrice(
  AssetIdentifier.create(AssetType.CURRENCY, 'USD')
);

// Get stock price
const stockProvider = factory.getProvider(AssetType.STOCK);
const aaplPrice = await stockProvider.getCurrentPrice(
  AssetIdentifier.create(AssetType.STOCK, 'AAPL')
);
```

## Error Handling

All providers:
- Return `null` on failure
- Log errors for debugging
- Use caching to reduce API calls
- Handle timeouts (5 seconds)

## Caching Strategy

- **Altinkaynak**: 1 minute cache (prices update frequently)
- **TwelveData**: 1 minute cache (rate limits apply)
- Cache key: `{assetType}:{symbol}`

## Future Enhancements

1. **Fallback Providers**: Add alternative APIs for redundancy
2. **Historical Data**: Store historical prices in database
3. **Webhooks**: Real-time price updates via webhooks
4. **Rate Limiting**: Implement proper rate limiting
5. **Monitoring**: Track API health and response times

## References

- [Altinkaynak Gold API](https://static.altinkaynak.com/Gold)
- [Altinkaynak Currency API](https://static.altinkaynak.com/Currency)
- [TwelveData API Documentation](https://twelvedata.com/docs)
