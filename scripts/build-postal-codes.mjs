import { createReadStream, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import readline from 'readline';
import Database from 'better-sqlite3';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', 'server', 'src', 'data');
const INPUT = join(DATA_DIR, 'postalCodes.txt');
const DB_PATH = join(DATA_DIR, 'cities.db');

if (!existsSync(INPUT)) { console.error('Postal codes file not found:', INPUT); process.exit(1); }

const db = new Database(DB_PATH);
db.pragma('journal_mode = OFF');
db.pragma('synchronous = OFF');
db.pragma('cache_size = -800000');

db.exec(`CREATE TABLE IF NOT EXISTS postalcodes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL,
  place TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT '',
  district TEXT NOT NULL DEFAULT '',
  lat REAL NOT NULL DEFAULT 0,
  lng REAL NOT NULL DEFAULT 0
)`);
db.exec(`CREATE INDEX IF NOT EXISTS idx_zipcode ON postalcodes(code)`);
db.exec(`CREATE INDEX IF NOT EXISTS idx_zip_place ON postalcodes(place)`);
db.exec(`CREATE INDEX IF NOT EXISTS idx_zip_country ON postalcodes(country)`);

const insert = db.prepare('INSERT INTO postalcodes (code, place, country, state, district, lat, lng) VALUES (?, ?, ?, ?, ?, ?, ?)');
let count = 0, batch = [];

const stream = createReadStream(INPUT, { encoding: 'utf-8', highWaterMark: 4 * 1024 * 1024 });
const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

console.log('Importing GeoNames postal codes into cities.db...');
for await (const line of rl) {
  if (!line) continue;
  const parts = line.split('\t');
  if (parts.length < 5) continue;

  const code = (parts[1] || '').trim();
  const place = (parts[2] || '').trim();
  const country = (parts[0] || '').trim();
  const state = (parts[3] || '').trim();
  const district = (parts[5] || '').trim();
  const lat = parseFloat(parts[9]) || 0;
  const lng = parseFloat(parts[10]) || 0;

  if (!code || !place) continue;

  batch.push([code, place, country, state, district, String(lat), String(lng)]);
  count++;
  if (count % 50000 === 0) process.stdout.write(`\r  ${(count / 1000000).toFixed(1)}M postal codes indexed`);
  if (batch.length >= 5000) {
    const tx = db.transaction(() => { for (const b of batch) insert.run(...b); });
    tx(); batch = [];
  }
}
if (batch.length > 0) {
  const tx = db.transaction(() => { for (const b of batch) insert.run(...b); });
  tx();
}

rl.close(); stream.destroy();
console.log(`\n\nTotal postal codes: ${count}`);

const stats = db.prepare('SELECT COUNT(*) as c FROM postalcodes').get();
console.log('Verified:', stats.c, 'rows');

// Test searches
for (const test of ['110001', '90210', 'EC1A 1BB', '10001']) {
  const res = db.prepare(`SELECT code, place, country, state FROM postalcodes WHERE code LIKE ? LIMIT 5`).all(`%${test}%`);
  console.log(`\n  "${test}": ${res.length} results`);
  for (const r of res) console.log(`    ${r.code} ${r.place}, ${r.state} (${r.country})`);
}

db.close();
console.log('\nDone!');
