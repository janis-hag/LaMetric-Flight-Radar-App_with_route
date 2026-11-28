const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const soundSetting = String(
  process.env.NOTIFICATION_SOUND ?? 'true'
).trim().toLowerCase();

const soundEnabled = !['false', '0', 'no', 'off'].includes(soundSetting);

module.exports = {
  // LaMetric Device Configuration
  lametric: {
    deviceIp: process.env.LAMETRIC_DEVICE_IP || '192.168.178.157',
    apiKey: process.env.LAMETRIC_API_KEY,
  },

  // Home location for flight tracking
  home: {
    latitude: parseFloat(process.env.HOME_LATITUDE) || 53.313912009645804,
    longitude: parseFloat(process.env.HOME_LONGITUDE) || -6.287110040207438,
  },

  // Tracking configuration
  tracking: {
    radiusMiles: parseFloat(process.env.RADIUS_MILES) || 10,
    pollIntervalSeconds: parseInt(process.env.POLL_INTERVAL_SECONDS) || 60,
    notificationCooldownMinutes: parseInt(process.env.COOLDOWN_MINUTES) || 5,
    // Fetch aircraft type/model (uses extra API credits per aircraft)
    fetchMetadata: process.env.FETCH_AIRCRAFT_METADATA === 'true',

    // Notification sound switch
  soundEnabled: soundEnabled,
  },

  // OpenSky API Configuration
  opensky: {
    baseUrl: 'https://opensky-network.org/api',
    tokenUrl: 'https://auth.opensky-network.org/auth/realms/opensky-network/protocol/openid-connect/token',
    // OAuth2 client credentials (10x more API credits)
    clientId: process.env.OPENSKY_CLIENT_ID || null,
    clientSecret: process.env.OPENSKY_CLIENT_SECRET || null,
  },
  airlabs: {
  apiKey: process.env.AIRLABS_API_KEY || null
  },
};
