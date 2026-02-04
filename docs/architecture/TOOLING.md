# Tooling Recommendations

## Overview

This document outlines the recommended tooling for the monorepo, focusing on maintainability and developer experience.

## Package Manager: pnpm

### Why pnpm?

- **Fast**: Symlinks instead of copying files
- **Strict**: Prevents phantom dependencies
- **Efficient**: Saves disk space
- **Workspace Support**: Built-in monorepo support

### Installation

```bash
npm install -g pnpm
```

### Configuration

**`pnpm-workspace.yaml`**:
```yaml
packages:
  - 'apps/*'
  - 'packages/*'
  - 'services/*'
```

### Usage

```bash
# Install all dependencies
pnpm install

# Add dependency to specific package
pnpm add react --filter @asset-tracker/web

# Run script in specific package
pnpm --filter @asset-tracker/shared build

# Run script in all packages
pnpm -r build
```

## Build System: Turborepo

### Why Turborepo?

- **Fast**: Parallel execution, intelligent caching
- **Simple**: Easy configuration
- **Scalable**: Handles large monorepos
- **Integration**: Works with any tool

### Installation

```bash
pnpm add -D turbo
```

### Configuration

**`turbo.json`**:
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
    },
    "type-check": {
      "dependsOn": ["^type-check"]
    }
  }
}
```

### Usage

```bash
# Run all builds
pnpm build

# Run in parallel
turbo run build --parallel

# Clear cache
turbo run build --force
```

## TypeScript: Project References

### Why Project References?

- **Incremental Builds**: Only rebuild changed packages
- **Type Checking**: Cross-package type checking
- **IDE Support**: Better IntelliSense
- **Performance**: Faster compilation

### Configuration

**Root `tsconfig.json`**:
```json
{
  "files": [],
  "references": [
    { "path": "./packages/shared" },
    { "path": "./packages/design-system" },
    { "path": "./packages/ui-components" },
    { "path": "./apps/web" },
    { "path": "./apps/mobile" }
  ]
}
```

**Package `tsconfig.json`**:
```json
{
  "compilerOptions": {
    "composite": true,
    "declaration": true,
    "declarationMap": true
  },
  "references": [
    { "path": "../shared" }
  ]
}
```

## Linting: ESLint

### Configuration

**Shared Config**: `packages/config/eslint/base.js`

**Package Usage**:
```json
{
  "extends": ["../../config/eslint/base.js"]
}
```

### Plugins

- `@typescript-eslint`: TypeScript rules
- `import`: Import/export rules
- `react`: React rules (for React packages)
- `react-hooks`: React Hooks rules

### Rules

- Import boundaries enforcement
- TypeScript best practices
- React best practices
- Accessibility rules

## Formatting: Prettier

### Configuration

**Shared Config**: `packages/config/prettier/.prettierrc.json`

```json
{
  "semi": true,
  "trailingComma": "es5",
  "singleQuote": true,
  "printWidth": 100,
  "tabWidth": 2
}
```

### Integration

**Pre-commit Hook** (Husky):
```bash
pnpm add -D husky lint-staged
npx husky install
```

**`.husky/pre-commit`**:
```bash
npx lint-staged
```

**`package.json`**:
```json
{
  "lint-staged": {
    "*.{ts,tsx}": ["eslint --fix", "prettier --write"],
    "*.{json,md}": ["prettier --write"]
  }
}
```

## Testing: Jest

### Configuration

**Shared Config**: `packages/config/jest/base.js`

### Setup

```javascript
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.test.ts'],
  collectCoverageFrom: ['src/**/*.ts', '!src/**/*.d.ts'],
};
```

## Versioning: Changesets

### Why Changesets?

- **Semantic Versioning**: Automatic version bumps
- **Changelog**: Auto-generated changelogs
- **PR Integration**: Version on merge

### Setup

```bash
pnpm add -D @changesets/cli
pnpm changeset init
```

### Usage

```bash
# Create changeset
pnpm changeset

# Version packages
pnpm changeset version

# Publish
pnpm changeset publish
```

## CI/CD: GitHub Actions

### Workflow Example

```yaml
name: CI

on: [push, pull_request]

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: pnpm/action-setup@v2
      - run: pnpm install
      - run: pnpm lint

  type-check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: pnpm/action-setup@v2
      - run: pnpm install
      - run: pnpm type-check

  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: pnpm/action-setup@v2
      - run: pnpm install
      - run: pnpm test

  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: pnpm/action-setup@v2
      - run: pnpm install
      - run: pnpm build
```

## IDE Support

### VS Code

**Recommended Extensions**:
- ESLint
- Prettier
- TypeScript and JavaScript Language Features
- Turbo

**Settings** (`.vscode/settings.json`):
```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "typescript.tsdk": "node_modules/typescript/lib",
  "typescript.enablePromptUseWorkspaceTsdk": true
}
```

## Summary

Recommended tooling stack:

✅ **pnpm**: Package manager  
✅ **Turborepo**: Build system  
✅ **TypeScript**: Project references  
✅ **ESLint**: Linting with boundaries  
✅ **Prettier**: Code formatting  
✅ **Jest**: Testing  
✅ **Changesets**: Versioning  
✅ **GitHub Actions**: CI/CD  

This stack provides:

- Fast development experience
- Clear dependency boundaries
- Easy onboarding
- Maintainable codebase
- Scalable architecture
