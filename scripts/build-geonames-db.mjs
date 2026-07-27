import { createReadStream, createWriteStream, existsSync, statSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import readline from 'readline';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', 'server', 'src', 'data');
const INPUT = join(DATA_DIR, 'allCountries.txt');
const OUTPUT = join(DATA_DIR, 'cities.ndjson');

const PPL_CODES = new Set([
  'PPL', 'PPLA', 'PPLA2', 'PPLA3', 'PPLA4', 'PPLC',
  'PPLCH', 'PPLF', 'PPLG', 'PPLH', 'PPLL', 'PPLQ',
  'PPLR', 'PPLS', 'PPLW', 'PPLX', 'STLMT',
]);

if (!existsSync(INPUT)) { console.error('GeoNames file not found.'); process.exit(1); }

console.log('Parsing GeoNames allCountries.txt -> NDJSON...');
console.log('Input:', INPUT);

let count = 0, pplCount = 0;
const stream = createReadStream(INPUT, { encoding: 'utf-8', highWaterMark: 4 * 1024 * 1024 });
const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });
const out = createWriteStream(OUTPUT, { encoding: 'utf-8' });

for await (const line of rl) {
  count++;
  if (count % 500000 === 0) process.stdout.write(`\r  Lines: ${(count / 1000000).toFixed(1)}M | Cities: ${(pplCount / 1000000).toFixed(1)}M`);

  const parts = line.split('\t');
  if (parts.length < 19) continue;
  const featureClass = parts[6], featureCode = parts[7];
  if (featureClass !== 'P' || !PPL_CODES.has(featureCode)) continue;

  const name = (parts[1] || parts[0] || '').substring(0, 200);
  const ascii = (parts[2] || name).substring(0, 200);
  const lat = parseFloat(parts[4]) || 0;
  const lng = parseFloat(parts[5]) || 0;
  const country = (parts[8] || '').substring(0, 10);
  const state = (parts[10] || '').substring(0, 20);
  const pop = parseInt(parts[14]) || 0;
  if (!name || !country) continue;

  out.write(JSON.stringify({ n: name, a: ascii, c: country, s: state, lt: lat, ln: lng, p: pop }) + '\n');
  pplCount++;
}

out.end();
const st = statSync(OUTPUT);
console.log(`\n\nTotal lines: ${count}`);
console.log(`Populated places: ${pplCount}`);
console.log(`Output: ${OUTPUT} (${(st.size / 1024 / 1024).toFixed(0)} MB)`);
console.log('Done!');
