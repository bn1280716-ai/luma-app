const path = require('path');
const { getSentryExpoConfig } = require('@sentry/react-native/metro');

const config = getSentryExpoConfig(__dirname);

config.resolver.assetExts = [...(config.resolver.assetExts || []), 'wasm'];

const origResolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === 'web' && moduleName === 'expo-sqlite') {
    return {
      filePath: path.resolve(__dirname, 'web-shims/expo-sqlite.js'),
      type: 'sourceFile',
    };
  }
  if (platform === 'web' && moduleName === '@react-native-masked-view/masked-view') {
    return {
      filePath: path.resolve(__dirname, 'web-shims/masked-view.js'),
      type: 'sourceFile',
    };
  }
  if (origResolve) return origResolve(context, moduleName, platform);
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
