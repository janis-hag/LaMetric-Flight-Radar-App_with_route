const fs = require('fs');
const path = require('path');

const airportMap = new Map();
const csvPath = path.join(__dirname, '../data/airport-codes.csv');

function parseCsvLine(line) {
  const fields = [];
  let field = '';
  let quoted = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        field += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (char === ',' && !quoted) {
      fields.push(field);
      field = '';
    } else {
      field += char;
    }
  }

  fields.push(field);
  return fields;
}

function loadAirports() {
  if (!fs.existsSync(csvPath)) {
    console.warn('⚠️ Airport database not found:', csvPath);
    return;
  }

  const lines = fs.readFileSync(csvPath, 'utf8')
    .split(/\r?\n/)
    .filter(Boolean);

  const headers = parseCsvLine(lines.shift());
  const index = Object.fromEntries(
    headers.map((name, i) => [name, i])
  );

  for (const line of lines) {
    const row = parseCsvLine(line);

    
const iata = row[index.iata_code]?.trim().toUpperCase();
const icao = row[index.icao_code]?.trim().toUpperCase();
const city = row[index.municipality]?.trim();
const scheduled = row[index.scheduled_service]?.trim();

if (!city || scheduled !== 'yes') {
  continue;
}

if (iata && /^[A-Z]{3}$/.test(iata)) {
  if (!airportMap.has(iata)) {
    airportMap.set(iata, city);
  }
}

if (icao && /^[A-Z]{4}$/.test(icao)) {
  if (!airportMap.has(icao)) {
    airportMap.set(icao, city);
  }
}

  }

  console.log(`🛫 Loaded ${airportMap.size} IATA airport names`);
}

function resolveAirportName(code) {
  if (!code) return null;

  const normalized = code.trim().toUpperCase();
  return airportMap.get(normalized) || null;
}

loadAirports();

module.exports = { resolveAirportName };
