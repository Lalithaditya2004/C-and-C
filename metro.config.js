const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// expo-sqlite's web storage shim ships a WebAssembly worker. Metro needs to
// treat the binary as an asset so the browser preview can bundle it.
config.resolver.assetExts.push('wasm');

module.exports = config;
