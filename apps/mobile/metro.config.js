const {getDefaultConfig, mergeConfig} = require('@react-native/metro-config');
const path = require('path');

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, '../..');
// pnpm does not always hoist react to the repo root; resolve from this app.
const singletonReact = path.dirname(
  require.resolve('react/package.json', {paths: [projectRoot]}),
);

/**
 * Metro configuration for pnpm monorepo
 * https://reactnative.dev/docs/metro
 *
 * Force a single React instance — nested copies (e.g. under
 * @tanstack/react-query) cause "Cannot read property 'useEffect' of null".
 *
 * @type {import('metro-config').MetroConfig}
 */
const config = {
  watchFolders: [monorepoRoot],
  resolver: {
    nodeModulesPaths: [
      path.resolve(projectRoot, 'node_modules'),
      path.resolve(monorepoRoot, 'node_modules'),
    ],
    extraNodeModules: {
      react: singletonReact,
    },
    unstable_enablePackageExports: false,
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
      return context.resolveRequest(context, moduleName, platform);
    },
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
