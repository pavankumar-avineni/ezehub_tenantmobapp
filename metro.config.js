const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// react-native-dotenv inlines .env values at transform time, and Metro caches
// transformed files. Tie the cache key to the .env contents so editing .env
// takes effect on the next `expo run:android` / `expo start` without --clear.
const envPath = path.join(__dirname, '.env');
const envHash = fs.existsSync(envPath)
  ? crypto.createHash('sha1').update(fs.readFileSync(envPath)).digest('hex').slice(0, 12)
  : 'no-env';
config.cacheVersion = `dotenv-${envHash}`;

module.exports = config;
