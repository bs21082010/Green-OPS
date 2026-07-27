import { createWriteStream, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', 'server', 'src', 'data');

if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });

async function download(url, zipPath, label) {
  console.log(`\nDownloading ${label}...`);
  console.log('  URL:', url);
  const resp = await fetch(url);
  if (!resp.ok || !resp.body) { console.error('  Failed:', resp.statusText); process.exit(1); }

  const total = parseInt(resp.headers.get('content-length') || '0');
  let downloaded = 0;
  const writer = createWriteStream(zipPath);
  const reader = resp.body.getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    writer.write(value);
    downloaded += value.length;
    if (total > 0) {
      process.stdout.write(`\r  ${(downloaded / 1024 / 1024).toFixed(0)} MB / ${(total / 1024 / 1024).toFixed(0)} MB (${(downloaded / total * 100).toFixed(1)}%)`);
    } else {
      process.stdout.write(`\r  ${(downloaded / 1024 / 1024).toFixed(0)} MB`);
    }
  }
  writer.close();
  console.log();
}

function extract(zipPath, destDir) {
  console.log('  Extracting...');
  if (process.platform === 'win32') {
    execSync(`powershell -Command "Expand-Archive -Path '${zipPath}' -DestinationPath '${destDir}' -Force"`, { stdio: 'pipe' });
  } else {
    execSync(`unzip -o "${zipPath}" -d "${destDir}"`, { stdio: 'pipe' });
  }
}

// 1. Cities dataset
const citiesZip = join(DATA_DIR, 'allCountries.zip');
const citiesTxt = join(DATA_DIR, 'allCountries.txt');
await download('https://download.geonames.org/export/dump/allCountries.zip', citiesZip, 'cities (~400 MB)');
extract(citiesZip, DATA_DIR);
if (!existsSync(citiesTxt)) { console.error('  Extraction failed'); process.exit(1); }
console.log('  Building cities SQLite table...');
await import('./build-geonames-sqlite.mjs');

// 2. Postal codes dataset
const postalZip = join(DATA_DIR, 'postalCodes.zip');
const postalTxt = join(DATA_DIR, 'postalCodes.txt');
await download('https://download.geonames.org/export/zip/allCountries.zip', postalZip, 'postal codes (~19 MB)');
extract(postalZip, DATA_DIR);
execSync(`move "${DATA_DIR}\\allCountries.txt" "${postalTxt}"`, { stdio: 'pipe' });
if (!existsSync(postalTxt)) { console.error('  Postal codes file not found'); process.exit(1); }
console.log('  Building postal codes SQLite table...');
await import('./build-postal-codes.mjs');

console.log('\nDone! GeoNames data ready at:', DATA_DIR);
