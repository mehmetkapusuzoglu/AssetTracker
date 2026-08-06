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
  // Keep native/heavy Node packages out of the serverless bundle (Next 14.2+)
  serverExternalPackages: ['firebase-admin', 'nodemailer'],
  experimental: {
    optimizePackageImports: [
      '@asset-tracker/shared',
      '@asset-tracker/design-system',
    ],
    // Fallback name for older Next 14.x toolchains
    serverComponentsExternalPackages: ['firebase-admin', 'nodemailer'],
    outputFileTracingRoot: path.join(__dirname, '../../'),
    outputFileTracingIncludes: {
      '/**': [
        '../../packages/**/*',
      ],
    },
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  // Disable ESLint completely during build
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.optimization = {
        ...config.optimization,
        minimize: true,
      };
    }
    return config;
  },
  onDemandEntries: {
    maxInactiveAge: 25 * 1000,
    pagesBufferLength: 2,
  },
};

module.exports = nextConfig;
