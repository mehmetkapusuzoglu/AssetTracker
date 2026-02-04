/** @type {import('next').NextConfig} */
const path = require('path');

const nextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    '@asset-tracker/shared',
    '@asset-tracker/design-system',
    '@asset-tracker/ui-components',
    '@asset-tracker/api-client',
  ],
  experimental: {
    optimizePackageImports: [
      '@asset-tracker/shared',
      '@asset-tracker/design-system',
    ],
    outputFileTracingRoot: path.join(__dirname, '../../'),
    outputFileTracingIncludes: {
      '/**': [
        '../../packages/**/*',
      ],
    },
  },
  typescript: {
    ignoreBuildErrors: false,
  },
};

module.exports = nextConfig;
