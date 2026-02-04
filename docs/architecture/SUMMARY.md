# Architecture Summary

## Quick Reference

### Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Web Frontend** | Next.js 14+, React 18+, Tailwind CSS | Web application |
| **Mobile Frontend** | Expo SDK 50+, React Native | iOS/Android apps |
| **Backend API** | Node.js, Express, GraphQL | Primary API service |
| **Core Services** | Java 17+, Spring Boot (Optional) | Heavy computations |
| **AI Service** | Python 3.11+, FastAPI | ML insights & correlations |
| **Database** | PostgreSQL + TimescaleDB | Time-series data |
| **Cache** | Redis | Performance optimization |
| **Message Queue** | RabbitMQ / Redis Streams | Event-driven architecture |

### Key Design Patterns

1. **Clean Architecture**: Separation of concerns (Domain, Application, Infrastructure, Presentation)
2. **CQRS**: Separate read/write models for performance
3. **Repository Pattern**: Abstract data access
4. **Event-Driven**: Real-time updates via events
5. **Microservices-Ready**: Modular design for future extraction

### Monorepo Structure

```
asset-tracker/
├── apps/              # Applications (web, mobile)
├── packages/          # Shared packages (shared, design-system, ui-components)
├── services/          # Backend services (api, ai, core)
├── database/          # Migrations and seeds
├── docs/              # Documentation
└── infrastructure/    # Deployment configs
```

### Data Flow Highlights

1. **User Actions** → Frontend → API Gateway → Backend → Database
2. **Price Updates** → External API → Backend → Cache → Database → Event Bus → AI Service → Frontend
3. **AI Insights** → Event Trigger → AI Service → ML Processing → Database → Frontend

### Performance Targets

- **Web**: Lighthouse score > 90
- **Mobile**: 60 FPS, < 3s initial load
- **API**: < 200ms response time (p95)
- **Database**: Optimized queries with proper indexing

### Security Measures

- JWT authentication with refresh tokens
- Encrypted data at rest and in transit
- Input validation and sanitization
- Rate limiting
- CORS configuration

### Scalability Strategy

- **Horizontal**: Stateless services, load balancing
- **Vertical**: Database optimization, efficient algorithms
- **Caching**: Multi-layer caching strategy
- **Database**: Read replicas, connection pooling

## Architecture Decisions

### Why Monorepo?
- Code sharing between platforms
- Consistent tooling and dependencies
- Easier refactoring across packages
- Single source of truth

### Why GraphQL + REST?
- **GraphQL**: Flexible queries, subscriptions, type safety
- **REST**: Specific endpoints (file uploads, webhooks)

### Why TimescaleDB?
- Native time-series optimization
- PostgreSQL compatibility
- Automatic partitioning and compression
- Excellent for price history data

### Why React Native (Expo)?
- Cross-platform code sharing
- Fast development cycle
- Over-the-air updates
- Rich ecosystem

### Why Clean Architecture?
- Testability
- Maintainability
- Framework independence
- Clear boundaries

## Next Steps

1. **Phase 1**: Core functionality
   - User authentication
   - Asset CRUD operations
   - Basic portfolio management
   - Real-time price updates

2. **Phase 2**: Advanced features
   - Historical charts
   - AI insights
   - Notifications
   - Multi-currency support

3. **Phase 3**: Enhancements
   - Social features
   - Advanced AI
   - Third-party integrations
   - Mobile widgets

## Documentation Index

- [Main Architecture](./ARCHITECTURE.md) - Complete architecture document
- [Data Flow](./DATA_FLOW.md) - Data flow diagrams and explanations
- [Design System](../../guides/DESIGN_SYSTEM.md) - Design tokens and guidelines
- [Development Guide](../../guides/DEVELOPMENT.md) - Development workflow
- [API Documentation](../../api/README.md) - API reference

## Questions?

For detailed information, refer to the full [ARCHITECTURE.md](./ARCHITECTURE.md) document.
