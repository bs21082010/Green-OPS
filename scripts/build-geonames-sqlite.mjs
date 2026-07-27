import { createReadStream, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import readline from 'readline';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', 'server', 'src', 'data');
const INPUT = join(DATA_DIR, 'allCountries.txt');
const DB_PATH = join(DATA_DIR, 'cities.db');

// Feature codes for populated places
const PPL_CODES = new Set([
  'PPL', 'PPLA', 'PPLA2', 'PPLA3', 'PPLA4', 'PPLC',
  'PPLCH', 'PPLF', 'PPLG', 'PPLH', 'PPLL', 'PPLQ',
  'PPLR', 'PPLS', 'PPLW', 'PPLX', 'STLMT',
]);

import { default as Database } from 'better-sqlite3';
const db = new Database(DB_PATH);

db.pragma('journal_mode = OFF');
db.pragma('synchronous = OFF');
db.pragma('cache_size = -800000');

db.exec(`CREATE TABLE IF NOT EXISTS cities (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  ascii TEXT NOT NULL,
  lat REAL NOT NULL DEFAULT 0,
  lng REAL NOT NULL DEFAULT 0,
  country TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT '',
  population INTEGER NOT NULL DEFAULT 0
)`);
db.exec(`CREATE INDEX IF NOT EXISTS idx_cities_name ON cities(name)`);
db.exec(`CREATE INDEX IF NOT EXISTS idx_cities_ascii ON cities(ascii)`);
db.exec(`CREATE INDEX IF NOT EXISTS idx_cities_country ON cities(country)`);

const insert = db.prepare('INSERT INTO cities (name, ascii, lat, lng, country, state, population) VALUES (?, ?, ?, ?, ?, ?, ?)');

const stream = createReadStream(INPUT, { encoding: 'utf-8', highWaterMark: 1024 * 1024 });
const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

let count = 0;
let pplCount = 0;
let batch = [];

console.log('Parsing GeoNames allCountries.txt -> SQLite...');
console.log('Input:', INPUT);

for await (const line of rl) {
  count++;
  if (count % 1000000 === 0) process.stdout.write(`\r  Lines: ${(count / 1000000).toFixed(1)}M | Cities: ${pplCount}`);

  const parts = line.split('\t');
  if (parts.length < 19) continue;

  const featureClass = parts[6];
  const featureCode = parts[7];
  if (featureClass !== 'P' || !PPL_CODES.has(featureCode)) continue;

  const name = (parts[1] || parts[0] || '').substring(0, 200);
  const ascii = (parts[2] || name).substring(0, 200);
  const lat = parseFloat(parts[4]) || 0;
  const lng = parseFloat(parts[5]) || 0;
  const country = (parts[8] || '').substring(0, 10);
  const state = (parts[10] || '').substring(0, 20);
  const population = parseInt(parts[14]) || 0;

  if (!name || !country) continue;

  batch.push([name, ascii, lat, lng, country, state, population]);
  pplCount++;

  if (batch.length >= 5000) {
    const tx = db.transaction(() => { for (const b of batch) insert.run(...b); });
    tx();
    batch = [];
  }
}

if (batch.length > 0) {
  const tx = db.transaction(() => { for (const b of batch) insert.run(...b); });
  tx();
}

console.log(`\n\nTotal lines: ${count}`);
console.log(`Populated places: ${pplCount}`);
console.log(`DB: ${DB_PATH}`);
console.log('Done!');
db.close();
