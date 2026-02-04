# Developer Onboarding Guide

## Welcome!

This guide will help you get started with the asset tracker monorepo.

## Prerequisites

- Node.js 20+ (LTS)
- pnpm 8+
- Git
- Code editor (VS Code recommended)

## Quick Start

### 1. Clone Repository

```bash
git clone <repository-url>
cd asset-tracker
```

### 2. Install Dependencies

```bash
pnpm install
```

This installs all dependencies for all packages in the monorepo.

### 3. Build Packages

```bash
pnpm build
```

This builds all packages in the correct order (respecting dependencies).

### 4. Start Development

```bash
# Start all services
pnpm dev

# Or start specific app
cd apps/web && pnpm dev
cd apps/mobile && pnpm dev
```

## Understanding the Structure

### Apps (`apps/`)

Applications that users interact with:

- **`apps/web`**: Next.js web application
- **`apps/mobile`**: React Native mobile app (Expo)

### Packages (`packages/`)

Shared code used across apps:

- **`packages/shared`**: Business logic, types, utilities
- **`packages/design-system`**: Design tokens, themes
- **`packages/ui-components`**: Reusable UI components
- **`packages/api-client`**: API client with React Query hooks
- **`packages/config`**: Shared configurations

### Services (`services/`)

Backend services:

- **`services/api`**: Main API service (Node.js)
- **`services/ai`**: AI service (Python)

## Key Concepts

### Workspace Protocol

Packages use `workspace:*` to reference other packages:

```json
{
  "dependencies": {
    "@asset-tracker/shared": "workspace:*"
  }
}
```

This means "use the local version of this package".

### TypeScript Project References

Packages reference each other for type checking:

```json
{
  "references": [
    { "path": "../shared" }
  ]
}
```

### Dependency Boundaries

**Important Rules**:

1. Apps can import from packages, NOT services
2. Packages can import from other packages (following rules)
3. Services can import from `packages/shared` only
4. `packages/shared` cannot import from anything in monorepo

See `docs/architecture/DEPENDENCY_BOUNDARIES.md` for details.

## Common Tasks

### Adding a New Component

1. Create component in `packages/ui-components/src/`
2. Export from `packages/ui-components/src/index.ts`
3. Use in apps: `import { Component } from '@asset-tracker/ui-components'`

### Adding a New Type

1. Add type to `packages/shared/src/types/`
2. Export from `packages/shared/src/index.ts`
3. Use anywhere: `import { Type } from '@asset-tracker/shared'`

### Adding a New API Endpoint

1. Add endpoint in `services/api/src/presentation/`
2. Add hook in `packages/api-client/src/queries/`
3. Use in apps: `import { useQuery } from '@asset-tracker/api-client'`

### Running Tests

```bash
# All tests
pnpm test

# Specific package
cd packages/shared && pnpm test
```

### Linting

```bash
# All packages
pnpm lint

# Specific package
cd packages/shared && pnpm lint
```

### Type Checking

```bash
# All packages
pnpm type-check

# Specific package
cd packages/shared && pnpm type-check
```

## Development Workflow

### 1. Create Feature Branch

```bash
git checkout -b feature/my-feature
```

### 2. Make Changes

- Follow dependency boundaries
- Write tests
- Update documentation

### 3. Test Changes

```bash
pnpm test
pnpm lint
pnpm type-check
```

### 4. Commit Changes

```bash
git add .
git commit -m "feat: add new feature"
```

### 5. Push and Create PR

```bash
git push origin feature/my-feature
```

## Code Style

### TypeScript

- Use TypeScript for all code
- Enable strict mode
- Use type inference where possible
- Export types explicitly

### Naming Conventions

- **Files**: kebab-case (`value-display.tsx`)
- **Components**: PascalCase (`ValueDisplay`)
- **Functions**: camelCase (`calculateValue`)
- **Constants**: UPPER_SNAKE_CASE (`MAX_VALUE`)

### Import Order

1. External dependencies
2. Internal packages
3. Relative imports

```typescript
// External
import React from 'react';
import { z } from 'zod';

// Internal packages
import { Money } from '@asset-tracker/shared';
import { colors } from '@asset-tracker/design-system';

// Relative
import { formatValue } from './utils';
```

## Useful Commands

```bash
# Install dependencies
pnpm install

# Build all packages
pnpm build

# Start development
pnpm dev

# Run tests
pnpm test

# Lint code
pnpm lint

# Type check
pnpm type-check

# Format code
pnpm format

# Clean build artifacts
pnpm clean
```

## Troubleshooting

### Build Fails

1. Check if all dependencies are installed: `pnpm install`
2. Check TypeScript errors: `pnpm type-check`
3. Check for circular dependencies: `pnpm lint`

### Type Errors

1. Rebuild packages: `pnpm build`
2. Check TypeScript project references
3. Clear TypeScript cache: `rm -rf node_modules/.cache`

### Import Errors

1. Check dependency boundaries
2. Verify package.json exports
3. Check TypeScript paths configuration

## Getting Help

- **Documentation**: Check `docs/` folder
- **Architecture**: See `docs/architecture/`
- **Guides**: See `docs/guides/`
- **Issues**: Create GitHub issue
- **Team**: Ask in team chat

## Next Steps

1. Read architecture documentation
2. Explore codebase structure
3. Pick a small task to start
4. Ask questions when stuck

Welcome to the team! 🎉
