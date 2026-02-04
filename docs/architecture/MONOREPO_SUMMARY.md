# Monorepo Structure - Quick Summary

## Overview

Maintainable monorepo structure with maximum code reuse, clean boundaries, and easy onboarding.

## Folder Structure

```
asset-tracker/
├── apps/              # Applications (web, mobile)
├── packages/          # Shared packages
│   ├── shared/        # Business logic, types, utils
│   ├── design-system/ # Design tokens
│   ├── ui-components/ # UI components
│   ├── api-client/    # API client
│   └── config/        # Shared configs
├── services/          # Backend services
└── docs/              # Documentation
```

## Dependency Flow

```
apps → packages/ui-components, api-client, design-system → packages/shared
services → packages/shared
```

## Key Rules

1. **Apps** can import from packages, NOT services
2. **Packages** can import from other packages (following rules)
3. **Services** can import from `packages/shared` only
4. **packages/shared** cannot import from monorepo

## Tooling

- **pnpm**: Package manager
- **Turborepo**: Build system
- **TypeScript**: Project references
- **ESLint**: Linting with boundaries
- **Prettier**: Formatting
- **Jest**: Testing

## Quick Start

```bash
# Install
pnpm install

# Build
pnpm build

# Dev
pnpm dev
```

## Documentation

- `MONOREPO_STRUCTURE.md` - Complete structure
- `DEPENDENCY_BOUNDARIES.md` - Dependency rules
- `TOOLING.md` - Tooling guide
- `ONBOARDING.md` - Developer onboarding

## Benefits

✅ Maximum code reuse  
✅ Clean boundaries  
✅ Easy onboarding  
✅ Maintainable  
✅ Scalable  
