import { createWriteStream, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', 'server', 'src', 'data');
const ZIP_PATH = join(DATA_DIR, 'allCountries.zip');
const TXT_PATH = join(DATA_DIR, 'allCountries.txt');

const GEO_URL = 'https://download.geonames.org/export/dump/allCountries.zip';

if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });

console.log('Downloading allCountries.zip from geonames.org...');
console.log('  URL:', GEO_URL);
console.log('  Size: ~400 MB');
console.log();

const response = await fetch(GEO_URL);
if (!response.ok || !response.body) { console.error('Download failed:', response.statusText); process.exit(1); }

const total = parseInt(response.headers.get('content-length') || '0');
let downloaded = 0;
const writer = createWriteStream(ZIP_PATH);
const reader = response.body.getReader();

while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  writer.write(value);
  downloaded += value.length;
  if (total > 0) {
    const pct = (downloaded / total * 100).toFixed(1);
    process.stdout.write(`\r  Downloaded: ${(downloaded / 1024 / 1024).toFixed(0)} MB / ${(total / 1024 / 1024).toFixed(0)} MB (${pct}%)`);
  } else {
    process.stdout.write(`\r  Downloaded: ${(downloaded / 1024 / 1024).toFixed(0)} MB`);
  }
}

writer.close();
console.log('\n\nDownload complete.');

// Extract ZIP
console.log('Extracting...');
if (process.platform === 'win32') {
  execSync(`powershell -Command "Expand-Archive -Path '${ZIP_PATH}' -DestinationPath '${DATA_DIR}' -Force"`, { stdio: 'inherit' });
} else {
  execSync(`unzip -o "${ZIP_PATH}" -d "${DATA_DIR}"`, { stdio: 'inherit' });
}

if (!existsSync(TXT_PATH)) { console.error('Extraction failed: allCountries.txt not found'); process.exit(1); }

const st = (await import('fs')).statSync(TXT_PATH);
console.log(`Extracted: ${TXT_PATH} (${(st.size / 1024 / 1024 / 1024).toFixed(1)} GB)`);

// Build SQLite DB
console.log('\nBuilding SQLite database...');
await import('./build-geonames-sqlite.mjs');

console.log('\nDone! GeoNames data ready at:', DATA_DIR);
