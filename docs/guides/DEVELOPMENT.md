# Development Guide

## Getting Started

### Prerequisites
- Node.js 20+ (LTS)
- pnpm 8+
- Docker & Docker Compose
- Python 3.11+ (for AI service)
- Git

### Initial Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd asset-tracker
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   ```

3. **Start infrastructure services**
   ```bash
   docker-compose up -d
   ```

4. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

5. **Run database migrations**
   ```bash
   pnpm db:migrate
   ```

6. **Seed database (optional)**
   ```bash
   pnpm db:seed
   ```

7. **Start development servers**
   ```bash
   pnpm dev
   ```

## Development Workflow

### Running Services

```bash
# Start all services
pnpm dev

# Start specific service
cd apps/web && pnpm dev
cd apps/mobile && pnpm dev
cd services/api && pnpm dev
cd services/ai && python -m uvicorn src.main:app --reload
```

### Code Organization

- **Feature-based**: Organize by feature, not by type
- **Shared code**: Use `packages/shared` for common logic
- **Platform-specific**: Keep platform differences in app folders

### Adding a New Feature

1. Create feature folder in appropriate app
2. Add shared types to `packages/shared`
3. Create API endpoints in `services/api`
4. Add UI components using design system
5. Write tests
6. Update documentation

### Testing

```bash
# Run all tests
pnpm test

# Run tests in watch mode
pnpm test:watch

# Run tests with coverage
pnpm test:coverage
```

### Linting & Formatting

```bash
# Lint code
pnpm lint

# Fix linting issues
pnpm lint:fix

# Format code
pnpm format
```

### Type Checking

```bash
# Check TypeScript types
pnpm type-check
```

## Git Workflow

### Branch Naming
- `feature/` - New features
- `fix/` - Bug fixes
- `refactor/` - Code refactoring
- `docs/` - Documentation updates

### Commit Messages
Follow conventional commits:
- `feat: add portfolio view`
- `fix: resolve price update issue`
- `refactor: improve API structure`
- `docs: update architecture docs`

### Pull Requests
1. Create feature branch
2. Make changes
3. Run tests and linting
4. Create PR with description
5. Request review
6. Merge after approval

## Database Management

### Migrations
```bash
# Create new migration
cd services/api
pnpm db:migrate:create <migration-name>

# Run migrations
pnpm db:migrate

# Rollback migration
pnpm db:migrate:rollback
```

### Seeding
```bash
# Seed database
pnpm db:seed

# Seed specific data
pnpm db:seed:assets
```

## API Development

### GraphQL
- Use GraphQL for flexible queries
- Define schemas in `services/api/src/presentation/graphql/schema`
- Implement resolvers in `services/api/src/presentation/graphql/resolvers`

### REST
- Use REST for specific endpoints (file uploads, webhooks)
- Define routes in `services/api/src/presentation/rest/routes`
- Implement controllers in `services/api/src/presentation/rest/controllers`

## Frontend Development

### Web (Next.js)
- Pages in `apps/web/src/app`
- Components in `apps/web/src/components`
- Use design system from `packages/design-system`

### Mobile (React Native/Expo)
- Screens in `apps/mobile/src/screens`
- Components in `apps/mobile/src/components`
- Use shared components from `packages/ui-components`

## AI Service Development

### Setup
```bash
cd services/ai
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### Running
```bash
python -m uvicorn src.main:app --reload --port 8001
```

### Adding New Models
1. Create model in `services/ai/src/models`
2. Add training script
3. Implement API endpoint
4. Add tests

## Debugging

### Frontend
- Use React DevTools
- Browser DevTools for network inspection
- React Query DevTools for cache inspection

### Backend
- Use VS Code debugger
- Add console.log (use structured logging in production)
- Check database queries with logging enabled

### Database
- Use pgAdmin or DBeaver
- Check query performance with EXPLAIN ANALYZE
- Monitor with PostgreSQL logs

## Performance Optimization

### Frontend
- Use React.memo for expensive components
- Implement code splitting
- Optimize images
- Use React Query caching

### Backend
- Optimize database queries
- Use Redis caching
- Implement pagination
- Use connection pooling

## Troubleshooting

### Common Issues

**Port already in use**
- Change port in `.env` or config files

**Database connection errors**
- Check Docker containers are running
- Verify connection string in `.env`

**Module not found**
- Run `pnpm install` in root
- Check workspace configuration

**Type errors**
- Run `pnpm type-check`
- Check TypeScript config

## Resources

- [Architecture Documentation](../architecture/)
- [Design System Guide](./DESIGN_SYSTEM.md)
- [API Documentation](../api/README.md)
