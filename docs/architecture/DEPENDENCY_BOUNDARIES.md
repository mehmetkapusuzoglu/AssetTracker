# Dependency Boundaries - Detailed Guide

## Overview

This document explains the dependency boundaries and rules for the monorepo to ensure clean separation of concerns and prevent circular dependencies.

## Dependency Graph

```
┌─────────────────────────────────────────────────────────────┐
│                        Dependency Flow                        │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  apps/web ──┐                                                │
│  apps/mobile┘                                                │
│      │                                                        │
│      ├──→ packages/ui-components                             │
│      ├──→ packages/api-client                                │
│      ├──→ packages/design-system                             │
│      └──→ packages/shared (types, utils only)                │
│                                                               │
│  packages/ui-components                                       │
│      │                                                        │
│      ├──→ packages/design-system                             │
│      └──→ packages/shared (types, utils)                      │
│                                                               │
│  packages/api-client                                          │
│      │                                                        │
│      └──→ packages/shared (types, validation)                 │
│                                                               │
│  packages/design-system                                       │
│      │                                                        │
│      └──→ (no dependencies)                                  │
│                                                               │
│  packages/shared                                              │
│      │                                                        │
│      └──→ (no dependencies, or minimal: zod)                 │
│                                                               │
│  services/api                                                 │
│      │                                                        │
│      └──→ packages/shared (domain models)                     │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

## Rules by Package

### Apps (apps/web, apps/mobile)

**Can Import From**:
- ✅ `packages/ui-components` - UI components
- ✅ `packages/api-client` - API hooks
- ✅ `packages/design-system` - Design tokens
- ✅ `packages/shared` - Types, utils, constants (NOT domain models)

**Cannot Import From**:
- ❌ `services/*` - Use API client instead
- ❌ Other apps
- ❌ `packages/shared/domain/*` - Domain models are backend-only

**Example**:
```typescript
// ✅ Good
import { ValueDisplay } from '@asset-tracker/ui-components';
import { usePortfolio } from '@asset-tracker/api-client';
import { colors } from '@asset-tracker/design-system';
import { AssetType } from '@asset-tracker/shared/types';

// ❌ Bad
import { Asset } from '@asset-tracker/shared/domain/entities/Asset'; // Domain models
import { PortfolioRepository } from '@asset-tracker/services/api'; // Services
```

### packages/ui-components

**Can Import From**:
- ✅ `packages/design-system` - Design tokens, themes
- ✅ `packages/shared` - Types, utils (NOT domain models)

**Cannot Import From**:
- ❌ `apps/*` - Apps depend on components, not vice versa
- ❌ `services/*` - No backend dependencies
- ❌ `packages/api-client` - Components should be pure

**Example**:
```typescript
// ✅ Good
import { colors } from '@asset-tracker/design-system';
import { Money } from '@asset-tracker/shared/types';

// ❌ Bad
import { usePortfolio } from '@asset-tracker/api-client'; // No hooks in components
import { Asset } from '@asset-tracker/shared/domain'; // No domain models
```

### packages/api-client

**Can Import From**:
- ✅ `packages/shared` - Types, validation schemas

**Cannot Import From**:
- ❌ `apps/*` - Apps depend on client, not vice versa
- ❌ `services/*` - Client is independent
- ❌ `packages/ui-components` - No UI dependencies
- ❌ `packages/design-system` - No design dependencies

**Example**:
```typescript
// ✅ Good
import { Portfolio } from '@asset-tracker/shared/types';
import { portfolioSchema } from '@asset-tracker/shared/validation';

// ❌ Bad
import { ValueDisplay } from '@asset-tracker/ui-components'; // No UI
import { colors } from '@asset-tracker/design-system'; // No design
```

### packages/shared

**Can Import From**:
- ✅ Minimal external dependencies (zod for validation)
- ✅ Nothing from monorepo

**Cannot Import From**:
- ❌ Any other package in monorepo
- ❌ Apps
- ❌ Services

**Purpose**: Pure business logic, no framework dependencies

**Example**:
```typescript
// ✅ Good
import { z } from 'zod'; // External dependency

// ❌ Bad
import { apiClient } from '@asset-tracker/api-client'; // No app dependencies
import { colors } from '@asset-tracker/design-system'; // No design dependencies
```

### services/api

**Can Import From**:
- ✅ `packages/shared` - Domain models, value objects, aggregates

**Cannot Import From**:
- ❌ `apps/*` - Services are independent
- ❌ `packages/ui-components` - No UI dependencies
- ❌ `packages/api-client` - Client depends on service, not vice versa
- ❌ `packages/design-system` - No design dependencies

**Example**:
```typescript
// ✅ Good
import { Portfolio } from '@asset-tracker/shared/domain/aggregates/Portfolio';
import { Money } from '@asset-tracker/shared/domain/value-objects/Money';

// ❌ Bad
import { ValueDisplay } from '@asset-tracker/ui-components'; // No UI
import { usePortfolio } from '@asset-tracker/api-client'; // No client
```

## Enforcement

### ESLint Rules

The ESLint configuration enforces these boundaries:

```javascript
// packages/config/eslint/base.js
'import/no-restricted-paths': [
  'error',
  {
    zones: [
      {
        target: './apps/*',
        from: './services',
        message: 'Apps cannot import from services directly'
      },
      // ... more rules
    ]
  }
]
```

### TypeScript Project References

TypeScript project references ensure type checking across packages:

```json
{
  "references": [
    { "path": "../shared" },
    { "path": "../design-system" }
  ]
}
```

### CI/CD Checks

GitHub Actions workflow checks boundaries:

```yaml
- name: Check dependency boundaries
  run: pnpm lint
```

## Common Patterns

### Sharing Types

**Location**: `packages/shared/src/types/`

**Usage in Apps**:
```typescript
import { AssetType, Portfolio } from '@asset-tracker/shared/types';
```

**Usage in Services**:
```typescript
import { Portfolio } from '@asset-tracker/shared/types';
```

### Sharing Domain Models

**Location**: `packages/shared/src/domain/`

**Usage in Services**:
```typescript
import { Portfolio } from '@asset-tracker/shared/domain/aggregates/Portfolio';
```

**Usage in Apps**: ❌ NOT ALLOWED - Use DTOs/types instead

### Sharing Utilities

**Location**: `packages/shared/src/utils/`

**Usage Anywhere**:
```typescript
import { formatCurrency } from '@asset-tracker/shared/utils/formatting';
```

### Sharing Validation

**Location**: `packages/shared/src/validation/`

**Usage in API Client**:
```typescript
import { portfolioSchema } from '@asset-tracker/shared/validation';
```

**Usage in Services**:
```typescript
import { portfolioSchema } from '@asset-tracker/shared/validation';
```

## Anti-Patterns

### ❌ Circular Dependencies

```typescript
// packages/ui-components imports packages/api-client
// packages/api-client imports packages/ui-components
// ❌ Circular dependency!
```

### ❌ Direct Service Imports in Apps

```typescript
// apps/web
import { PortfolioRepository } from '@asset-tracker/services/api';
// ❌ Apps should use API client, not services directly
```

### ❌ Domain Models in Apps

```typescript
// apps/web
import { Portfolio } from '@asset-tracker/shared/domain/aggregates/Portfolio';
// ❌ Apps should use DTOs/types, not domain models
```

### ❌ Framework Dependencies in Shared

```typescript
// packages/shared
import { useState } from 'react';
// ❌ Shared should be framework-agnostic
```

## Migration Guide

### Moving Code Between Packages

1. **Identify Dependencies**: Check what the code depends on
2. **Check Boundaries**: Ensure move doesn't violate rules
3. **Update Imports**: Update all imports across monorepo
4. **Update Exports**: Update package.json exports
5. **Test**: Run tests and type checking

### Adding New Package

1. Create folder in appropriate location
2. Add package.json with workspace protocol
3. Configure TypeScript project references
4. Add to workspace in root package.json
5. Update ESLint boundaries if needed
6. Run `pnpm install`

## Summary

Dependency boundaries ensure:

✅ **Clean Separation**: Each package has clear responsibilities  
✅ **No Circular Dependencies**: Unidirectional dependency flow  
✅ **Easy Testing**: Isolated packages are easier to test  
✅ **Better Performance**: Clear boundaries enable better caching  
✅ **Maintainability**: Easy to understand and modify code  
