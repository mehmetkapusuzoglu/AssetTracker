# Data Flow Architecture

## Overview

This document describes the data flow through the system, from user interactions to data storage and AI processing.

## User Interaction Flow

```
User Action (Web/Mobile)
    ↓
Frontend State Management (Zustand/React Query)
    ↓
API Client (Shared Package)
    ↓
API Gateway / BFF
    ↓
Backend Service (Node.js)
    ↓
Domain Layer → Infrastructure Layer
    ↓
Database (PostgreSQL) / Cache (Redis)
```

## Real-Time Price Updates

```
External Market Data API
    ↓
Backend Service (WebSocket/SSE)
    ↓
Cache Update (Redis)
    ↓
Database Write (PostgreSQL - TimescaleDB)
    ↓
Event Bus (Message Queue)
    ↓
AI Service (Consumes Events)
    ↓
Frontend (WebSocket Subscription)
    ↓
UI Update (React Query Invalidation)
```

## AI Insights Generation

```
Price Update Event
    ↓
AI Service (Python)
    ↓
Historical Data Query (PostgreSQL)
    ↓
ML Model Processing
    ↓
Insight Generation
    ↓
Database Write (Insights Table)
    ↓
Cache Update (Redis)
    ↓
Frontend Poll/Subscription
    ↓
UI Display
```

## Data Storage Strategy

### Time-Series Data (Prices)
- **Storage**: PostgreSQL with TimescaleDB
- **Partitioning**: Time-based (daily/weekly)
- **Retention**: Configurable (default: 1 year)
- **Compression**: Automatic after retention period

### User Data (Portfolios, Assets)
- **Storage**: PostgreSQL (standard tables)
- **Indexing**: User ID, Asset ID, Type
- **Relations**: Foreign keys with cascading deletes

### Cache Strategy
- **Prices**: 1-5 minute TTL
- **Portfolios**: 1 minute TTL
- **Insights**: 1 hour TTL
- **User Sessions**: 24 hour TTL

## Event-Driven Architecture

### Event Types
- `PriceUpdated`: Asset price change
- `AssetAdded`: New asset added to portfolio
- `AssetRemoved`: Asset removed from portfolio
- `PortfolioUpdated`: Portfolio changes
- `InsightGenerated`: New AI insight available

### Event Flow
```
Domain Event (Backend)
    ↓
Event Bus (RabbitMQ/Redis Streams)
    ↓
Subscribers:
    - AI Service (for insights)
    - Notification Service (alerts)
    - Analytics Service (tracking)
```

## API Request Flow

### GraphQL Query
```
Client Request
    ↓
GraphQL Resolver
    ↓
Application Service (Use Case)
    ↓
Repository (Data Access)
    ↓
Database Query
    ↓
Response Mapping
    ↓
Client Response
```

### REST Endpoint
```
Client Request
    ↓
REST Controller
    ↓
Application Service (Use Case)
    ↓
Repository (Data Access)
    ↓
Database Query
    ↓
DTO Mapping
    ↓
Client Response
```

## Error Handling Flow

```
Error Occurs
    ↓
Error Handler (Middleware)
    ↓
Logging (Structured Logs)
    ↓
Error Tracking (Sentry)
    ↓
User-Friendly Error Response
    ↓
Client Error Handling
    ↓
UI Error Display
```

## Authentication Flow

```
Login Request
    ↓
Authentication Service
    ↓
Credential Validation
    ↓
JWT Token Generation
    ↓
Refresh Token (Database)
    ↓
Response (Access + Refresh Tokens)
    ↓
Client Storage (Secure)
    ↓
Subsequent Requests (Bearer Token)
    ↓
Token Validation (Middleware)
    ↓
Request Processing
```
