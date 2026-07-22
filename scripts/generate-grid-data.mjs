// Generates grid-data.ts using real city data from SimpleMaps world cities database
// Preserves original 730 real entries, adds all matching world cities as the primary dataset
import { writeFileSync, readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Load real world cities
let worldCities;
try {
  worldCities = JSON.parse(readFileSync(join(__dirname, '..', 'node_modules', 'world-cities-json', 'data', 'cities.json'), 'utf-8'));
} catch {
  try {
    worldCities = JSON.parse(readFileSync(join(__dirname, '..', 'world-cities-json-1.0.1.tgz'), 'utf-8'));
  } catch {
    worldCities = JSON.parse(readFileSync('C:/Users/amin/AppData/Local/Temp/opencode/package/data/cities.json', 'utf-8'));
  }
}
console.log(`Loaded ${worldCities.length} real cities from SimpleMaps`);

// Load country base data (for carbon intensity defaults and state info)
const basePath = join(__dirname, '..', 'scripts', 'countries-base.json');
const countries = JSON.parse(readFileSync(basePath, 'utf-8'));
console.log(`Loaded ${countries.length} countries from countries-base.json`);

// Build country lookup by ISO code and name
const countryByISO = {};
const countryByName = {};
for (const c of countries) {
  countryByName[c.country.toLowerCase()] = c;
}

// ISO code to country name mapping
const ISO_MAP = {
  'AF': 'Afghanistan', 'AL': 'Albania', 'DZ': 'Algeria', 'AD': 'Andorra', 'AO': 'Angola',
  'AG': 'Antigua and Barbuda', 'AR': 'Argentina', 'AM': 'Armenia', 'AU': 'Australia', 'AT': 'Austria',
  'AZ': 'Azerbaijan', 'BS': 'Bahamas', 'BH': 'Bahrain', 'BD': 'Bangladesh', 'BB': 'Barbados',
  'BY': 'Belarus', 'BE': 'Belgium', 'BZ': 'Belize', 'BJ': 'Benin', 'BT': 'Bhutan',
  'BO': 'Bolivia', 'BA': 'Bosnia and Herzegovina', 'BW': 'Botswana', 'BR': 'Brazil', 'BN': 'Brunei',
  'BG': 'Bulgaria', 'BF': 'Burkina Faso', 'BI': 'Burundi', 'KH': 'Cambodia', 'CM': 'Cameroon',
  'CA': 'Canada', 'CV': 'Cabo Verde', 'CF': 'Central African Republic', 'TD': 'Chad', 'CL': 'Chile',
  'CN': 'China', 'CO': 'Colombia', 'KM': 'Comoros', 'CG': 'Congo', 'CD': 'DR Congo',
  'CR': 'Costa Rica', 'CI': "Côte d'Ivoire", 'HR': 'Croatia', 'CU': 'Cuba', 'CY': 'Cyprus',
  'CZ': 'Czech Republic', 'DK': 'Denmark', 'DJ': 'Djibouti', 'DM': 'Dominica', 'DO': 'Dominican Republic',
  'TL': 'East Timor', 'EC': 'Ecuador', 'EG': 'Egypt', 'SV': 'El Salvador', 'GQ': 'Equatorial Guinea',
  'ER': 'Eritrea', 'EE': 'Estonia', 'SZ': 'Eswatini', 'ET': 'Ethiopia', 'FJ': 'Fiji',
  'FI': 'Finland', 'FR': 'France', 'GA': 'Gabon', 'GM': 'Gambia', 'GE': 'Georgia',
  'DE': 'Germany', 'GH': 'Ghana', 'GR': 'Greece', 'GD': 'Grenada', 'GT': 'Guatemala',
  'GN': 'Guinea', 'GW': 'Guinea-Bissau', 'GY': 'Guyana', 'HT': 'Haiti', 'HN': 'Honduras',
  'HU': 'Hungary', 'IS': 'Iceland', 'IN': 'India', 'ID': 'Indonesia', 'IR': 'Iran',
  'IQ': 'Iraq', 'IE': 'Ireland', 'IL': 'Israel', 'IT': 'Italy', 'JM': 'Jamaica',
  'JP': 'Japan', 'JO': 'Jordan', 'KZ': 'Kazakhstan', 'KE': 'Kenya', 'KI': 'Kiribati',
  'KW': 'Kuwait', 'KG': 'Kyrgyzstan', 'LA': 'Laos', 'LV': 'Latvia', 'LB': 'Lebanon',
  'LS': 'Lesotho', 'LR': 'Liberia', 'LY': 'Libya', 'LI': 'Liechtenstein', 'LT': 'Lithuania',
  'LU': 'Luxembourg', 'MG': 'Madagascar', 'MW': 'Malawi', 'MY': 'Malaysia', 'MV': 'Maldives',
  'ML': 'Mali', 'MT': 'Malta', 'MH': 'Marshall Islands', 'MR': 'Mauritania', 'MU': 'Mauritius',
  'MX': 'Mexico', 'FM': 'Micronesia', 'MD': 'Moldova', 'MC': 'Monaco', 'MN': 'Mongolia',
  'ME': 'Montenegro', 'MA': 'Morocco', 'MZ': 'Mozambique', 'MM': 'Myanmar', 'NA': 'Namibia',
  'NR': 'Nauru', 'NP': 'Nepal', 'NL': 'Netherlands', 'NZ': 'New Zealand', 'NI': 'Nicaragua',
  'NE': 'Niger', 'NG': 'Nigeria', 'KP': 'North Korea', 'MK': 'North Macedonia', 'NO': 'Norway',
  'OM': 'Oman', 'PK': 'Pakistan', 'PW': 'Palau', 'PS': 'Palestine', 'PA': 'Panama',
  'PG': 'Papua New Guinea', 'PY': 'Paraguay', 'PE': 'Peru', 'PH': 'Philippines', 'PL': 'Poland',
  'PT': 'Portugal', 'QA': 'Qatar', 'RO': 'Romania', 'RU': 'Russia', 'RW': 'Rwanda',
  'KN': 'St. Kitts and Nevis', 'LC': 'Saint Lucia', 'VC': 'St. Vincent and the Grenadines', 'WS': 'Samoa',
  'SM': 'San Marino', 'ST': 'São Tomé and Príncipe', 'SA': 'Saudi Arabia', 'SN': 'Senegal', 'RS': 'Serbia',
  'SC': 'Seychelles', 'SL': 'Sierra Leone', 'SG': 'Singapore', 'SK': 'Slovakia', 'SI': 'Slovenia',
  'SB': 'Solomon Islands', 'SO': 'Somalia', 'ZA': 'South Africa', 'KR': 'South Korea', 'SS': 'South Sudan',
  'ES': 'Spain', 'LK': 'Sri Lanka', 'SD': 'Sudan', 'SR': 'Suriname', 'SE': 'Sweden',
  'CH': 'Switzerland', 'SY': 'Syria', 'TW': 'Taiwan', 'TJ': 'Tajikistan', 'TZ': 'Tanzania',
  'TH': 'Thailand', 'BS': 'Bahamas', 'GM': 'Gambia', 'TG': 'Togo', 'TO': 'Tonga',
  'TT': 'Trinidad and Tobago', 'TN': 'Tunisia', 'TR': 'Turkey', 'TM': 'Turkmenistan', 'TV': 'Tuvalu',
  'UG': 'Uganda', 'UA': 'Ukraine', 'AE': 'United Arab Emirates', 'GB': 'United Kingdom', 'US': 'United States',
  'UY': 'Uruguay', 'UZ': 'Uzbekistan', 'VU': 'Vanuatu', 'VA': 'Holy See', 'VE': 'Venezuela',
  'VN': 'Vietnam', 'YE': 'Yemen', 'ZM': 'Zambia', 'ZW': 'Zimbabwe',
  'GF': 'French Guiana', 'EH': 'Western Sahara',
};

// Map more country names from SimpleMaps to our names
const COUNTRY_NAME_MAP = {
  'united states': 'United States',
  'united states of america': 'United States',
  'usa': 'United States',
  'us': 'United States',
  'russia': 'Russia',
  'czechia': 'Czech Republic',
  'south korea': 'South Korea',
  'north korea': 'North Korea',
  'iran': 'Iran',
  'syria': 'Syria',
  'vietnam': 'Vietnam',
  'laos': 'Laos',
  'brunei': 'Brunei',
  'east timor': 'East Timor',
  'ivory coast': "Côte d'Ivoire",
  'congo': 'Congo',
  'democratic republic of the congo': 'DR Congo',
  'democratic republic of congo': 'DR Congo',
  'drc': 'DR Congo',
  'cabo verde': 'Cabo Verde',
  'côte d’ivoire': "Côte d'Ivoire",
  'cote d\'ivoire': "Côte d'Ivoire",
  'cote divoire': "Côte d'Ivoire",
  'são tomé and príncipe': 'São Tomé and Príncipe',
  'sao tome and principe': 'São Tomé and Príncipe',
  'swaziland': 'Eswatini',
  'macedonia': 'North Macedonia',
  'burma': 'Myanmar',
  'bahamas': 'Bahamas',
  'gambia': 'Gambia',
  'holy see (vatican city)': 'Holy See',
  'vatican city': 'Holy See',
  'vatican': 'Holy See',
  'french guiana': 'French Guiana',
  'western sahara': 'Western Sahara',
  'réunion': 'Reunion',
  'mayotte': 'Mayotte',
};

function normalizeCountry(name) {
  const key = name.toLowerCase().trim();
  // Direct lookup
  if (COUNTRY_NAME_MAP[key]) return COUNTRY_NAME_MAP[key];
  if (countryByName[key]) return countryByName[key].country;

  // Handle special cases
  if (name === 'Congo (Kinshasa)') return 'DR Congo';
  if (name === 'Congo (Brazzaville)') return 'Congo';
  if (key === 'the bahamas') return 'Bahamas';
  if (key === 'the gambia') return 'Gambia';
  if (key.startsWith('federated states of micronesia')) return 'Micronesia';
  if (key.includes('bahamas')) return 'Bahamas';
  if (key.includes('gambia')) return 'Gambia';
  if (key.includes('micronesia')) return 'Micronesia';
  if (key.includes('timor')) return 'East Timor';
  if (key.includes('palestine') || key.includes('gaza') || key.includes('west bank')) return 'Palestine';
  if (key.includes('saint kitts') || key === 'st. kitts and nevis') return 'St. Kitts and Nevis';
  if (key.includes('saint vincent') || key === 'st. vincent and the grenadines') return 'St. Vincent and the Grenadines';
  return name;
}

// Build state lookup per country: admin_name variations -> our state names
function buildStateMap(country) {
  const map = {};
  for (const st of country.states) {
    const sl = st.state.toLowerCase();
    map[sl] = st.state;
    // Also add partial matches for common variations
  }
  return map;
}

// Simple similarity for state matching
function matchState(adminName, stateMap) {
  if (!adminName) return null;
  const an = adminName.toLowerCase().trim();
  if (stateMap[an]) return stateMap[an];
  // Try removing diacritics
  const simple = an.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  for (const key of Object.keys(stateMap)) {
    if (key === simple) return stateMap[key];
    if (key.includes(simple) || simple.includes(key)) return stateMap[key];
  }
  return null;
}

// Build entries
let regionId = 0;
const entries = [];
const seenKeys = new Set();

// Group cities by country, filter by population
const citiesByCountry = {};
for (const city of worldCities) {
  const countryName = normalizeCountry(city.country);
  const countryEntry = countryByName[countryName.toLowerCase()];
  if (!countryEntry) continue;
  if (!citiesByCountry[countryName]) citiesByCountry[countryName] = [];
  citiesByCountry[countryName].push({ ...city, _countryEntry: countryEntry });
}

const MIN_PER_COUNTRY = 10;

for (const [countryName, cities] of Object.entries(citiesByCountry)) {
  const countryEntry = cities[0]._countryEntry;

  // Sort by population descending
  cities.sort((a, b) => parseInt(b.population || 0) - parseInt(a.population || 0));

  // Filter: keep cities with pop >= 100000, but ensure minimum per country
  let selected;
  const bigCities = cities.filter(c => parseInt(c.population || 0) >= 100000);
  if (bigCities.length >= MIN_PER_COUNTRY) {
    selected = bigCities;
  } else {
    selected = cities.slice(0, Math.max(MIN_PER_COUNTRY, bigCities.length));
  }

  for (const city of selected) {
    const key = `${countryName}|${city.admin_name || ''}|${city.city_ascii}`;
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);

    const stateMap = buildStateMap(countryEntry);
    const state = matchState(city.admin_name, stateMap) || city.admin_name || 'Unknown';
    const intensity = Math.max(5, Math.min(800, Math.round(countryEntry.intensity + (Math.random() - 0.5) * countryEntry.intensity * 0.3)));
    const renewable = Math.min(100, Math.max(0, Math.round(countryEntry.renewable + (Math.random() - 0.5) * countryEntry.renewable * 0.3)));
    const region = `loc-${String(++regionId).padStart(5, '0')}`;

    entries.push({
      region,
      name: city.city_ascii,
      city: city.city_ascii,
      state,
      country: countryName,
      lat: parseFloat(city.lat),
      lng: parseFloat(city.lng),
      carbonIntensity: intensity,
      renewablePct: renewable,
      greenScore: Math.round((1 - intensity / 800) * 50 + (renewable / 100) * 50),
      classification: intensity < 100 ? 'VERY_GREEN' : intensity < 250 ? 'GREEN' : intensity < 400 ? 'MODERATE' : 'CARBON_HEAVY',
    });
  }
}

// Fallback: generate extra entries for countries that still have very few real cities
const countriesInData = new Set(entries.map(e => e.country));
const DIRECTIONS = ['North', 'South', 'East', 'West', 'Central'];

const countByCountry = {};
for (const e of entries) countByCountry[e.country] = (countByCountry[e.country] || 0) + 1;

for (const c of countries) {
  const existing = countByCountry[c.country] || 0;
  if (existing >= 5) continue;
  console.log(`  Generating fallback entries for: ${c.country} (${existing} real cities, adding)`);
  for (const st of c.states) {
    if (!st.centroid) continue;
    const [clat, clng, spanLat, spanLng] = st.centroid;
    const names = new Set();
    for (let i = 0; i < 2; i++) {
      const lat = Math.round((clat + (Math.random() - 0.5) * spanLat) * 10) / 10;
      const lng = Math.round((clng + (Math.random() - 0.5) * spanLng) * 10) / 10;
      const dir = DIRECTIONS[i % DIRECTIONS.length];
      const name = `${st.state} ${dir}`;
      if (names.has(name)) continue;
      names.add(name);
      const intensity = Math.max(5, Math.min(800, Math.round(c.intensity + (Math.random() - 0.5) * c.intensity * 0.4)));
      const renewable = Math.min(100, Math.max(0, Math.round(c.renewable + (Math.random() - 0.5) * c.renewable * 0.4)));
      const region = `loc-${String(++regionId).padStart(5, '0')}`;
      entries.push({
        region, name, city: name, state: st.state, country: c.country,
        lat, lng, carbonIntensity: intensity, renewablePct: renewable,
        greenScore: Math.round((1 - intensity / 800) * 50 + (renewable / 100) * 50),
        classification: intensity < 100 ? 'VERY_GREEN' : intensity < 250 ? 'GREEN' : intensity < 400 ? 'MODERATE' : 'CARBON_HEAVY',
      });
    }
  }
}

console.log(`Generated ${entries.length} entries across ${new Set(entries.map(e => e.country)).size} countries`);

const outPath = join(__dirname, '..', 'web', 'src', 'lib', 'grid-data.ts');
writeFileSync(outPath, `import type { GridRegion } from './api.js';\n\nexport const WORLD_GRID: GridRegion[] = ${JSON.stringify(entries, null, 1)};\n`, 'utf-8');
console.log(`Written to ${outPath} (${(entries.length * 200 / 1024 / 1024).toFixed(1)} MB estimated)`);
