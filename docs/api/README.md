# API Documentation

## Overview

The Asset Tracker API provides both GraphQL and REST endpoints for managing assets, portfolios, and retrieving insights.

## Base URLs

- **Development**: `http://localhost:3000/api`
- **GraphQL**: `http://localhost:3000/graphql`
- **AI Service**: `http://localhost:8001/api/v1`

## Authentication

All API requests require authentication using JWT tokens.

### Getting Tokens

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

Response:
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
  "expiresIn": 3600
}
```

### Using Tokens

Include the access token in the Authorization header:

```http
Authorization: Bearer <access-token>
```

## GraphQL API

### Endpoint
`POST /graphql`

### Example Query

```graphql
query GetPortfolio($id: ID!) {
  portfolio(id: $id) {
    id
    name
    totalValue
    currency
    assets {
      id
      type
      symbol
      name
      amount
      currentPrice
      lastUpdated
    }
  }
}
```

### Example Mutation

```graphql
mutation AddAsset($input: AddAssetInput!) {
  addAsset(input: $input) {
    id
    symbol
    name
    amount
    currentPrice
  }
}
```

### Subscriptions

```graphql
subscription PriceUpdates($assetIds: [ID!]!) {
  priceUpdates(assetIds: $assetIds) {
    assetId
    price
    timestamp
  }
}
```

## REST API

### Assets

#### Get All Assets
```http
GET /api/v1/assets
Authorization: Bearer <token>
```

#### Get Asset by ID
```http
GET /api/v1/assets/:id
Authorization: Bearer <token>
```

#### Create Asset
```http
POST /api/v1/assets
Authorization: Bearer <token>
Content-Type: application/json

{
  "type": "stock",
  "symbol": "AAPL",
  "name": "Apple Inc.",
  "amount": 10,
  "currency": "USD",
  "purchasePrice": 150.00
}
```

#### Update Asset
```http
PATCH /api/v1/assets/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "amount": 15
}
```

#### Delete Asset
```http
DELETE /api/v1/assets/:id
Authorization: Bearer <token>
```

### Portfolios

#### Get All Portfolios
```http
GET /api/v1/portfolios
Authorization: Bearer <token>
```

#### Get Portfolio by ID
```http
GET /api/v1/portfolios/:id
Authorization: Bearer <token>
```

#### Create Portfolio
```http
POST /api/v1/portfolios
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "My Portfolio",
  "currency": "USD"
}
```

### Price History

#### Get Price History
```http
GET /api/v1/assets/:id/history?from=2024-01-01&to=2024-12-31&interval=1d
Authorization: Bearer <token>
```

## AI Service API

### Insights

#### Get Portfolio Insights
```http
GET /api/v1/insights/portfolio/:portfolioId
Authorization: Bearer <token>
```

Response:
```json
{
  "portfolioId": "uuid",
  "insights": [
    {
      "type": "correlation",
      "title": "Strong correlation detected",
      "description": "Gold and USD show strong negative correlation",
      "confidence": 0.85,
      "timestamp": "2024-01-15T10:00:00Z"
    }
  ],
  "generatedAt": "2024-01-15T10:00:00Z"
}
```

### Correlations

#### Get Asset Correlations
```http
GET /api/v1/correlations?assetIds=asset1,asset2,asset3
Authorization: Bearer <token>
```

### Recommendations

#### Get Portfolio Recommendations
```http
GET /api/v1/recommendations/portfolio/:portfolioId
Authorization: Bearer <token>
```

## Error Responses

All errors follow this format:

```json
{
  "error": {
    "code": "ASSET_NOT_FOUND",
    "message": "Asset with ID 'xxx' not found",
    "statusCode": 404,
    "timestamp": "2024-01-15T10:00:00Z"
  }
}
```

### Common Error Codes

- `UNAUTHORIZED` (401): Missing or invalid token
- `FORBIDDEN` (403): Insufficient permissions
- `NOT_FOUND` (404): Resource not found
- `VALIDATION_ERROR` (400): Invalid input data
- `INTERNAL_ERROR` (500): Server error

## Rate Limiting

- **Authenticated**: 1000 requests/hour
- **Unauthenticated**: 100 requests/hour

Rate limit headers:
```
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 999
X-RateLimit-Reset: 1642248000
```

## WebSocket API

### Connection
```
ws://localhost:3000/ws?token=<access-token>
```

### Events

#### Subscribe to Price Updates
```json
{
  "type": "subscribe",
  "channel": "prices",
  "assetIds": ["asset1", "asset2"]
}
```

#### Price Update Event
```json
{
  "type": "price_update",
  "data": {
    "assetId": "asset1",
    "price": 150.25,
    "timestamp": "2024-01-15T10:00:00Z"
  }
}
```

## SDKs

### JavaScript/TypeScript
```typescript
import { AssetTrackerClient } from '@asset-tracker/sdk';

const client = new AssetTrackerClient({
  baseUrl: 'http://localhost:3000',
  token: 'your-token'
});

const portfolio = await client.portfolios.get('portfolio-id');
```

## Postman Collection

A Postman collection is available in `docs/api/postman/` for testing the API.
