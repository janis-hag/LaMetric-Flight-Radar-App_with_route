/**
 * LaMetric Local Push Client
 *
 * Pushes notifications directly to LaMetric device on local network.
 * Uses curl for reliable local network access (bypasses WARP/VPN issues).
 */

const { execSync } = require('child_process');
const config = require('./config');

function formatCityName(city) {
  return city.split(',')[0].trim().slice(0, 12).trim();
}

function groupText(text, groupSize = 9) {
  const characters = Array.from(text);
  const groups = [];

  for (let index = 0; index < characters.length; index += groupSize) {
    groups.push(characters.slice(index, index + groupSize).join(''));
  }

  return groups.join(' ');
}

class LaMetricClient {
  constructor() {
    this.deviceIp = config.lametric.deviceIp;
    this.apiKey = config.lametric.apiKey;
    this.baseUrl = `http://${this.deviceIp}:8080/api/v2`;

    console.log(`📡 LaMetric client initialized`);
    console.log(`   Device: ${this.deviceIp}`);
    console.log(
  `🔊 Notification sound: ${
    config.tracking.soundEnabled ? 'ENABLED' : 'DISABLED'
  }`
);
  }

  /**
   * Execute a curl request to the LaMetric device
   * Works on Windows, macOS, and Linux
   */
  curlRequest(method, endpoint, data = null) {
    const url = `${this.baseUrl}${endpoint}`;
    const auth = `dev:${this.apiKey}`;

    // Use curl.exe on Windows to avoid PowerShell's Invoke-WebRequest alias
    const curlCmd = process.platform === 'win32' ? 'curl.exe' : 'curl';

    let cmd = `${curlCmd} -s -X ${method} -u "${auth}"`;

    if (data) {
      const jsonData = JSON.stringify(data);
      // Escape double quotes for shell compatibility (works on Windows + Unix)
      const escaped = jsonData.replace(/"/g, '\\"');
      cmd += ` -H "Content-Type: application/json" -d "${escaped}"`;
    }

    cmd += ` "${url}"`;

    try {
      const result = execSync(cmd, { timeout: 10000, encoding: 'utf8', shell: true });
      return { success: true, data: result ? JSON.parse(result) : {} };
    } catch (error) {
      console.error('❌ Request failed:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Push a simple notification
   */
  pushNotification({ text, icon = '8879', sound = null, priority = 'info' }) {
    const payload = {
      priority,
      icon_type: 'none',
      model: {
        frames: [{ icon, text }],
      },
    };

    if (sound) {
      payload.model.sound = { category: 'notifications', id: sound };
    }

    return this.pushRawNotification(payload);
  }

  /**
   * Push a raw notification payload
   */
  pushRawNotification(payload) {
    console.log('📤 Pushing notification to LaMetric...');
    const result = this.curlRequest('POST', '/device/notifications', payload);

    if (result.success) {
      console.log('✅ Notification sent');
    }

    return result;
  }

  /**
   * Push an enhanced flight notification with scrolling text
   *
   * All info in ONE frame that scrolls continuously left-to-right
   *
   * @param {Object} flight - Flight information
   * @param {string} flight.callsign - Flight callsign (e.g., "EIN123")
   * @param {number} flight.altitude - Altitude in feet
   * @param {string} [flight.typecode] - Aircraft type (e.g., "A320", "B738")
   * @param {string} [flight.origin] - Origin airport code
   * @param {string} [flight.destination] - Destination airport code
   */


  pushFlightNotification(flight) {
   const callsign = flight.callsign || 'Aircraft';
   const altitude = flight.altitude ?? 0;
   const altitudeText = altitude > 0
     ? `${Math.round(altitude).toLocaleString()} m`
     : 'Ground';

   const aircraftModel =
     flight.aircraftModel || flight.typecode || null;

   const parts = [callsign];

   if (flight.origin && flight.destination) {
    parts.push(
      `${formatCityName(flight.origin)} → ${formatCityName(flight.destination)}`
    );
   }

   if (aircraftModel) {
    parts.push(aircraftModel);
   }

   if (altitudeText) {
    parts.push(altitudeText);
   }


   const scrollingText = groupText(parts.join(' |'));
    

   const payload = {
     priority: 'info',
     icon_type: 'none',
     lifetime: 10000, // Dismiss after 10 seconds and return to clock
     model: {
       cycles: 3,
       frames: [{
         icon: '8879',
          text: scrollingText
      }]
     }
   };

// Add sound only when explicitly enabled.
if (config.tracking.soundEnabled === true) {
  payload.model.sound = {
    category: 'notifications',
    id: 'notification'
  };
} else {
  delete payload.model.sound;
  console.log('🔇 Sending notification without sound');
}

   return this.pushRawNotification(payload);
 }
  

  /**
   * Dismiss all notifications and return to clock
   */
  dismissNotifications() {
    console.log('🔄 Dismissing all notifications...');
    const result = this.curlRequest('DELETE', '/device/notifications');

    if (result.success) {
      console.log('✅ Notifications dismissed - back to clock');
    }

    return result;
  }

  /**
   * Switch to clock app
   */
  switchToClock() {
    console.log('🕐 Switching to clock...');
    const result = this.curlRequest('PUT', '/device/apps/com.lametric.clock', { activate: true });

    if (result.success) {
      console.log('✅ Switched to clock');
    }

    return result;
  }

  /**
   * Test the connection to the device
   */
  testConnection() {
    console.log(`   Connecting to: ${this.baseUrl}/device`);
    const result = this.curlRequest('GET', '/device');

    if (result.success) {
      console.log('✅ Connected to LaMetric:', result.data.name);
    } else {
      console.error('❌ Cannot connect to LaMetric');
    }

    return result;
  }
}

module.exports = LaMetricClient;
