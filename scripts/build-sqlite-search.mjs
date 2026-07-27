import { createReadStream, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import readline from 'readline';
import Database from 'better-sqlite3';

const __dirname = dirname(fileURLToPath(import.meta.url));
const NDJSON = join(__dirname, '..', 'server', 'src', 'data', 'cities.ndjson');
const DB_PATH = join(__dirname, '..', 'server', 'src', 'data', 'cities.db');

if (!existsSync(NDJSON)) { console.error('NDJSON not found:', NDJSON); process.exit(1); }

const db = new Database(DB_PATH);
db.pragma('journal_mode = OFF');
db.pragma('synchronous = OFF');
db.pragma('cache_size = -800000');

db.exec(`CREATE TABLE IF NOT EXISTS cities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  ascii TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT '',
  lat REAL NOT NULL DEFAULT 0,
  lng REAL NOT NULL DEFAULT 0,
  population INTEGER NOT NULL DEFAULT 0
)`);
db.exec(`CREATE INDEX IF NOT EXISTS idx_name ON cities(ascii)`);
db.exec(`CREATE INDEX IF NOT EXISTS idx_country ON cities(country)`);

const insert = db.prepare('INSERT INTO cities (name, ascii, country, state, lat, lng, population) VALUES (?, ?, ?, ?, ?, ?, ?)');
let count = 0, batch = [];

const stream = createReadStream(NDJSON, { encoding: 'utf-8', highWaterMark: 4 * 1024 * 1024 });
const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

console.log('Building SQLite search DB from NDJSON...');
for await (const line of rl) {
  if (!line) continue;
  try {
    const c = JSON.parse(line);
    batch.push([c.n || '', c.a || c.n || '', c.c || '', c.s || '', c.lt || 0, c.ln || 0, c.p || 0]);
    count++;
    if (count % 100000 === 0) process.stdout.write(`\r  ${(count / 1000000).toFixed(1)}M cities indexed`);
    if (batch.length >= 5000) {
      const tx = db.transaction(() => { for (const b of batch) insert.run(...b); });
      tx(); batch = [];
    }
  } catch {}
}
if (batch.length > 0) {
  const tx = db.transaction(() => { for (const b of batch) insert.run(...b); });
  tx();
}

rl.close(); stream.destroy();
console.log(`\n\nTotal: ${count} cities`);
console.log(`DB: ${DB_PATH}`);

const stats = db.prepare('SELECT COUNT(*) as c FROM cities').get();
console.log('Verified:', stats.c, 'rows');

// Test search
const testQuery = 'ambikapur';
const results = db.prepare(`SELECT name, country, population FROM cities WHERE ascii LIKE ? LIMIT 10`).all(`%${testQuery}%`);
console.log(`\nTest search "${testQuery}":`, results.length, 'results');
results.forEach((r) => console.log(`  ${r.name} (${r.country}) pop:${r.population}`));

db.close();
console.log('Done!');
