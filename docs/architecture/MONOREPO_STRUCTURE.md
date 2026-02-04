# Monorepo Structure - Maintainability Focus

## Overview

This document outlines the monorepo structure for the asset tracking application, focusing on maximum code reuse, clean separation of concerns, and easy developer onboarding.

## Core Principles

1. **Maximum Code Reuse**: Share business logic, types, and utilities
2. **Clean Boundaries**: Clear dependency rules prevent coupling
3. **Easy Onboarding**: Intuitive structure, clear documentation
4. **Maintainability**: Easy to find, modify, and test code
5. **Scalability**: Structure supports growth

---

## Folder Structure

```
asset-tracker/
├── apps/                          # Applications (entry points)
│   ├── web/                       # React web application
│   │   ├── src/
│   │   │   ├── app/              # Next.js app router
│   │   │   ├── components/       # Web-specific components
│   │   │   ├── pages/            # Page components
│   │   │   └── lib/              # Web-specific utilities
│   │   ├── public/
│   │   ├── next.config.js
│   │   └── package.json
│   │
│   └── mobile/                    # React Native mobile app
│       ├── src/
│       │   ├── app/              # Expo router
│       │   ├── components/       # Mobile-specific components
│       │   ├── screens/          # Screen components
│       │   └── lib/              # Mobile-specific utilities
│       ├── app.json
│       ├── expo.config.js
│       └── package.json
│
├── packages/                      # Shared packages
│   ├── shared/                    # Shared business logic
│   │   ├── src/
│   │   │   ├── domain/          # Domain models (entities, VOs)
│   │   │   ├── types/           # TypeScript types
│   │   │   ├── utils/            # Utility functions
│   │   │   ├── constants/       # Constants
│   │   │   └── validation/      # Validation schemas (Zod)
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── design-system/            # Design tokens & components
│   │   ├── src/
│   │   │   ├── tokens/          # Colors, spacing, typography
│   │   │   ├── components/      # Shared UI components
│   │   │   └── themes/          # Theme definitions
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── ui-components/            # Platform-agnostic components
│   │   ├── src/
│   │   │   ├── core/            # Core component logic
│   │   │   ├── web/             # Web implementations
│   │   │   └── native/          # Native implementations
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── api-client/               # API client (shared)
│   │   ├── src/
│   │   │   ├── client/          # HTTP client
│   │   │   ├── queries/         # React Query hooks
│   │   │   ├── mutations/       # Mutation hooks
│   │   │   └── types/           # API types
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── config/                   # Shared configurations
│       ├── eslint/
│       ├── typescript/
│       ├── prettier/
│       └── jest/
│
├── services/                     # Backend services
│   ├── api/                      # Main API service
│   │   ├── src/
│   │   │   ├── domain/          # Domain layer
│   │   │   ├── application/     # Application layer
│   │   │   ├── infrastructure/   # Infrastructure layer
│   │   │   └── presentation/    # API layer
│   │   ├── tests/
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── ai/                       # AI service (Python)
│       ├── src/
│       ├── requirements.txt
│       └── Dockerfile
│
├── database/                     # Database related
│   ├── migrations/               # Database migrations
│   ├── seeds/                    # Seed data
│   └── schemas/                  # Database schemas
│
├── infrastructure/               # Infrastructure as code
│   ├── docker/                  # Docker configs
│   ├── kubernetes/              # K8s manifests
│   └── terraform/               # Terraform configs
│
├── tools/                        # Development tools
│   ├── scripts/                 # Build/deploy scripts
│   └── generators/              # Code generators
│
├── docs/                         # Documentation
│   ├── architecture/
│   ├── api/
│   ├── design/
│   └── guides/
│
├── .github/                      # GitHub workflows
│   └── workflows/
│
├── package.json                  # Root package.json
├── pnpm-workspace.yaml          # pnpm workspace config
├── turbo.json                    # Turborepo config
├── tsconfig.json                 # Root TypeScript config
├── .eslintrc.json                # Root ESLint config
├── .prettierrc.json              # Prettier config
└── README.md                     # Root README
```

---

## Dependency Boundaries

### Dependency Rules

```
┌─────────────────────────────────────────────────────────┐
│                    Dependency Flow                       │
├─────────────────────────────────────────────────────────┤
│                                                           │
│  apps/                                                    │
│    ↓                                                      │
│  packages/ui-components, packages/api-client             │
│    ↓                                                      │
│  packages/shared, packages/design-system                 │
│    ↓                                                      │
│  services/api (via API)                                  │
│    ↓                                                      │
│  packages/shared (domain models)                         │
│                                                           │
└─────────────────────────────────────────────────────────┘
```

### Rules

1. **Apps** can depend on:
   - `packages/ui-components`
   - `packages/api-client`
   - `packages/design-system`
   - `packages/shared` (types, utils only)
   - ❌ NOT on `services/` directly

2. **packages/ui-components** can depend on:
   - `packages/design-system`
   - `packages/shared` (types, utils)
   - ❌ NOT on `apps/` or `services/`

3. **packages/api-client** can depend on:
   - `packages/shared` (types, validation)
   - ❌ NOT on `apps/` or `services/` directly

4. **packages/shared** can depend on:
   - Nothing (pure business logic)
   - ❌ NOT on any other packages

5. **services/api** can depend on:
   - `packages/shared` (domain models)
   - ❌ NOT on `apps/` or other `packages/`

### Enforcement

Use ESLint import rules to enforce boundaries:

```json
{
  "rules": {
    "import/no-restricted-paths": [
      "error",
      {
        "zones": [
          {
            "target": "./apps/*",
            "from": "./services",
            "message": "Apps cannot import from services directly"
          },
          {
            "target": "./packages/shared",
            "from": "./apps",
            "message": "Shared cannot import from apps"
          }
        ]
      }
    ]
  }
}
```

---

## Package Details

### packages/shared

**Purpose**: Pure business logic, domain models, types, utilities

**Exports**:
```typescript
// Domain models
export * from './domain/entities';
export * from './domain/value-objects';
export * from './domain/aggregates';

// Types
export * from './types/asset';
export * from './types/portfolio';

// Utilities
export * from './utils/formatting';
export * from './utils/calculations';

// Validation
export * from './validation/schemas';

// Constants
export * from './constants';
```

**Dependencies**: None (or minimal: zod for validation)

**Used By**: All apps, services, and other packages

### packages/design-system

**Purpose**: Design tokens, theme definitions, base components

**Exports**:
```typescript
// Tokens
export * from './tokens/colors';
export * from './tokens/spacing';
export * from './tokens/typography';
export * from './tokens/motion';

// Themes
export * from './themes/light';
export * from './themes/dark';

// Base components (if framework-agnostic)
export * from './components/Button';
export * from './components/Input';
```

**Dependencies**: None (or minimal styling library)

**Used By**: `packages/ui-components`, `apps/web`, `apps/mobile`

### packages/ui-components

**Purpose**: Platform-agnostic component logic with platform-specific implementations

**Structure**:
```
ui-components/
├── src/
│   ├── core/              # Core logic (framework-agnostic)
│   │   ├── ValueDisplay/
│   │   │   ├── ValueDisplay.tsx    # Core logic
│   │   │   └── types.ts
│   │   └── StatCard/
│   │
│   ├── web/               # Web implementations
│   │   └── ValueDisplay/
│   │       └── ValueDisplay.web.tsx
│   │
│   └── native/             # Native implementations
│       └── ValueDisplay/
│           └── ValueDisplay.native.tsx
```

**Exports**:
```typescript
// Platform-specific exports
export { ValueDisplay } from './web/ValueDisplay';
export { StatCard } from './web/StatCard';
// or
export { ValueDisplay } from './native/ValueDisplay';
```

**Dependencies**: `packages/design-system`, `packages/shared`

**Used By**: `apps/web`, `apps/mobile`

### packages/api-client

**Purpose**: API client with React Query hooks

**Exports**:
```typescript
// Client
export { apiClient } from './client';

// Hooks
export { usePortfolio } from './queries/portfolio';
export { useAssets } from './queries/assets';
export { useCreateAsset } from './mutations/assets';

// Types
export * from './types';
```

**Dependencies**: `packages/shared` (types, validation)

**Used By**: `apps/web`, `apps/mobile`

---

## Tooling Recommendations

### Package Manager: pnpm

**Why pnpm?**
- Fast installs (symlinks, not copies)
- Strict dependency resolution
- Workspace support
- Disk space efficient

**Configuration** (`pnpm-workspace.yaml`):
```yaml
packages:
  - 'apps/*'
  - 'packages/*'
  - 'services/*'
```

### Build System: Turborepo

**Why Turborepo?**
- Fast builds (parallel execution)
- Intelligent caching
- Task orchestration
- Easy to configure

**Configuration** (`turbo.json`):
```json
{
  "$schema": "https://turbo.build/schema.json",
  "pipeline": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": [".next/**", "dist/**", "build/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "lint": {
      "dependsOn": ["^lint"]
    },
    "test": {
      "dependsOn": ["^build"],
      "outputs": ["coverage/**"]
    }
  }
}
```

### TypeScript: Project References

**Why Project References?**
- Incremental builds
- Type checking across packages
- Better IDE support
- Faster compilation

**Configuration**:
```json
{
  "compilerOptions": {
    "composite": true,
    "declaration": true,
    "declarationMap": true
  },
  "references": [
    { "path": "../shared" },
    { "path": "../design-system" }
  ]
}
```

### Linting: ESLint

**Configuration**: Shared config in `packages/config/eslint`

**Rules**:
- Import boundaries
- TypeScript rules
- React rules
- Accessibility rules

### Formatting: Prettier

**Configuration**: Shared config in `packages/config/prettier`

**Integration**: Pre-commit hooks with Husky

### Testing: Jest + React Testing Library

**Configuration**: Shared config in `packages/config/jest`

**Setup**: Per-package test configs

### CI/CD: GitHub Actions

**Workflows**:
- Lint and type check
- Test
- Build
- Deploy (conditional)

---

## Development Workflow

### Initial Setup

```bash
# Install dependencies
pnpm install

# Build all packages
pnpm build

# Start development
pnpm dev
```

### Adding a New Package

1. Create folder in `packages/`
2. Add `package.json` with workspace protocol
3. Add to workspace in root `package.json`
4. Configure TypeScript project references
5. Run `pnpm install`

### Adding a New App

1. Create folder in `apps/`
2. Add `package.json` with dependencies
3. Configure build tools (Next.js, Expo, etc.)
4. Add to Turborepo pipeline

### Code Sharing Example

**Shared Domain Model**:
```typescript
// packages/shared/src/domain/entities/Asset.ts
export class Asset {
  // Domain logic
}
```

**Used in Backend**:
```typescript
// services/api/src/domain/entities/Asset.ts
export { Asset } from '@asset-tracker/shared/domain/entities/Asset';
```

**Used in Frontend**:
```typescript
// apps/web/src/components/AssetCard.tsx
import { Asset } from '@asset-tracker/shared';
```

---

## Onboarding Guide

### For New Developers

1. **Clone Repository**
   ```bash
   git clone <repo-url>
   cd asset-tracker
   ```

2. **Install Dependencies**
   ```bash
   pnpm install
   ```

3. **Read Documentation**
   - `README.md` - Overview
   - `docs/architecture/` - Architecture docs
   - `docs/guides/DEVELOPMENT.md` - Development guide

4. **Start Development**
   ```bash
   pnpm dev
   ```

5. **Understand Structure**
   - `apps/` - Applications you'll work on
   - `packages/` - Shared code
   - `services/` - Backend services

### Key Concepts

- **Workspace Protocol**: `workspace:*` in package.json
- **TypeScript Project References**: For type checking
- **Turborepo**: For build orchestration
- **Dependency Boundaries**: Follow the rules

---

## Best Practices

### 1. Package Naming

- Use `@asset-tracker/` scope
- Descriptive names: `@asset-tracker/shared`, not `@asset-tracker/common`
- Consistent naming across packages

### 2. Versioning

- Use `workspace:*` for internal packages
- Semantic versioning for published packages
- Changeset for version management

### 3. Testing

- Unit tests in each package
- Integration tests in apps
- Shared test utilities in `packages/shared`

### 4. Documentation

- README in each package
- JSDoc comments for exports
- Architecture docs in `docs/`

### 5. Code Organization

- Feature-based in apps
- Layer-based in services
- Domain-based in shared

---

## Migration Strategy

### From Separate Repos

1. Create monorepo structure
2. Move code to appropriate locations
3. Update imports
4. Configure workspaces
5. Update CI/CD

### Gradual Migration

1. Start with shared packages
2. Move one app at a time
3. Update dependencies incrementally
4. Test thoroughly at each step

---

## Summary

This monorepo structure provides:

✅ **Maximum Code Reuse**: Shared domain, types, utilities  
✅ **Clean Boundaries**: Clear dependency rules  
✅ **Easy Onboarding**: Intuitive structure, clear docs  
✅ **Maintainability**: Easy to find and modify code  
✅ **Scalability**: Supports growth and new features  
