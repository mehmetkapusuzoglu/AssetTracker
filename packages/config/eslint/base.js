/**
 * Base ESLint configuration
 * Shared across all packages
 */

module.exports = {
  root: true,
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
    project: './tsconfig.json',
  },
  plugins: ['@typescript-eslint', 'import'],
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:import/recommended',
    'plugin:import/typescript',
    'prettier',
  ],
  rules: {
    // Import boundaries
    'import/no-restricted-paths': [
      'error',
      {
        zones: [
          // Apps cannot import from services
          {
            target: './apps/*',
            from: './services',
            message: 'Apps cannot import from services directly. Use API client instead.',
          },
          // Shared cannot import from apps or services
          {
            target: './packages/shared',
            from: ['./apps', './services'],
            message: 'Shared package cannot import from apps or services.',
          },
          // Services cannot import from apps
          {
            target: './services/*',
            from: './apps',
            message: 'Services cannot import from apps.',
          },
          // Design system cannot import from apps or services
          {
            target: './packages/design-system',
            from: ['./apps', './services'],
            message: 'Design system cannot import from apps or services.',
          },
        ],
      },
    ],
    // TypeScript rules
    '@typescript-eslint/no-unused-vars': [
      'error',
      { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
    ],
    '@typescript-eslint/explicit-function-return-type': 'off',
    '@typescript-eslint/explicit-module-boundary-types': 'off',
    '@typescript-eslint/no-explicit-any': 'warn',
    // Import rules
    'import/order': [
      'error',
      {
        groups: [
          'builtin',
          'external',
          'internal',
          'parent',
          'sibling',
          'index',
        ],
        'newlines-between': 'always',
        alphabetize: {
          order: 'asc',
          caseInsensitive: true,
        },
      },
    ],
  },
  settings: {
    'import/resolver': {
      typescript: {
        alwaysTryTypes: true,
        project: './tsconfig.json',
      },
    },
  },
};
