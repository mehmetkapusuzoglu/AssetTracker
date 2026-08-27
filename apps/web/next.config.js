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
  // firebase-admin pulls jwks-rsa → jose; pin jose@4 via pnpm overrides (CJS-safe).
  // Keep these external so Vercel doesn't double-bundle native deps.
  serverExternalPackages: ['firebase-admin', 'nodemailer', 'jose', 'jwks-rsa'],
  experimental: {
    optimizePackageImports: [
      '@asset-tracker/shared',
      '@asset-tracker/design-system',
    ],
    serverComponentsExternalPackages: ['firebase-admin', 'nodemailer', 'jose', 'jwks-rsa'],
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
  async redirects() {
    return [
      {
        source: '/privacy',
        destination: '/privacy_policy',
        permanent: true,
      },
    ];
  },
};

module.exports = nextConfig;
