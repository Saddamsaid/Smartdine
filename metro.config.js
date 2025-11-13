// metro.config.js
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Add custom extensions (e.g., SVG, MDX)
config.resolver.assetExts.push('db', 'svg', 'md');
config.resolver.sourceExts.push('jsx', 'js', 'ts', 'tsx', 'svg');

module.exports = config;