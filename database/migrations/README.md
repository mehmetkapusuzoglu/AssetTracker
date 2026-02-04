# Database Migrations

## Running Migrations

```bash
# Using psql
psql -U postgres -d asset_tracker -f migrations/001_initial_schema.sql

# Or using migration tool (when implemented)
pnpm db:migrate
```

## Migration Files

- `001_initial_schema.sql` - Initial database schema for MVP

## Schema Overview

- `users` - User accounts
- `portfolios` - User portfolios
- `assets` - Assets in portfolios
- `market_prices` - Time-series market price data (hypertable)
- `valuation_snapshots` - Time-series valuation snapshots (hypertable)
