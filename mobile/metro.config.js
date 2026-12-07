// Ship the FES2022 Gulf tide constants (consts.bin) as a bundled asset.
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push("bin", "geojson");

module.exports = config;
