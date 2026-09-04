const {getDefaultConfig, mergeConfig} = require('@react-native/metro-config');
const path = require('path');

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, '../..');
const singletonReact = path.dirname(
  require.resolve('react/package.json', {paths: [projectRoot]}),
);
const babelRuntimeRoot = path.dirname(
  require.resolve('@babel/runtime/package.json', {paths: [projectRoot]}),
);

/**
 * Metro configuration for pnpm monorepo
 * https://reactnative.dev/docs/metro
 *
 * @type {import('metro-config').MetroConfig}
 */
const config = {
  // pnpm stores real packages under root node_modules/.pnpm — Metro must crawl
  // them. Block native build trees so Windows FallbackWatcher does not crash
  // when Gradle creates/deletes .cxx temps.
  watchFolders: [
    path.resolve(monorepoRoot, 'packages'),
    path.resolve(monorepoRoot, 'node_modules'),
  ],
  resolver: {
    nodeModulesPaths: [
      path.resolve(projectRoot, 'node_modules'),
      path.resolve(monorepoRoot, 'node_modules'),
    ],
    extraNodeModules: {
      react: singletonReact,
      '@babel/runtime': babelRuntimeRoot,
    },
    unstable_enablePackageExports: false,
    blockList: [
      new RegExp(
        `${path
          .resolve(monorepoRoot, 'apps/web')
          .replace(/[/\\]/g, '[/\\\\]')}[/\\\\].*`,
      ),
      new RegExp(
        `${path
          .resolve(monorepoRoot, 'services')
          .replace(/[/\\]/g, '[/\\\\]')}[/\\\\].*`,
      ),
      /[/\\]\.cxx[/\\]/,
      /[/\\]CMakeFiles[/\\]/,
      /[/\\]CMakeTmp[/\\]/,
      /[/\\]android[/\\]\.gradle[/\\]/,
      /[/\\]android[/\\]build[/\\]/,
      /[/\\]android[/\\]app[/\\]build[/\\]/,
    ],
    resolveRequest: (context, moduleName, platform) => {
      if (
        moduleName === 'react' ||
        moduleName === 'react/jsx-runtime' ||
        moduleName === 'react/jsx-dev-runtime'
      ) {
        return {
          type: 'sourceFile',
          filePath: require.resolve(moduleName, {paths: [projectRoot]}),
        };
      }
      if (
        moduleName === '@babel/runtime' ||
        moduleName.startsWith('@babel/runtime/')
      ) {
        return {
          type: 'sourceFile',
          filePath: require.resolve(moduleName, {paths: [projectRoot]}),
        };
      }
      return context.resolveRequest(context, moduleName, platform);
    },
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
