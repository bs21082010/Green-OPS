import { readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const src = readFileSync(join(__dirname, '..', 'web', 'src', 'lib', 'grid-data.ts'), 'utf-8');
const jsonStr = src.replace(/^import type.*?;\n\nexport const WORLD_GRID: GridRegion\[\] = /, '').replace(/;\s*$/, '');
const worldGrid = JSON.parse(jsonStr);

let output = '// Auto-generated from world grid -- all 195 countries\n';
output += 'const GRID: Record<string, { intensity: number; renewable: number; name: string; city: string; state: string; country: string; lat: number; lng: number }> = {\n';
for (const loc of worldGrid) {
  // Add slight random variance for realistic live data
  const inten = Math.max(5, loc.carbonIntensity + Math.round((Math.random() - 0.5) * 20));
  const ren = Math.min(100, Math.max(0, loc.renewablePct + Math.round((Math.random() - 0.5) * 10)));
  const k = loc.region;
  const esc = s => s.replace(/'/g, "\\'");
  output += `  '${k}': { intensity: ${inten}, renewable: ${ren}, name: '${esc(loc.name)}', city: '${esc(loc.city)}', state: '${esc(loc.state)}', country: '${esc(loc.country)}', lat: ${loc.lat}, lng: ${loc.lng} },\n`;
}
output += '};\n\nexport { GRID };\n';

writeFileSync(join(__dirname, '..', 'server', 'src', 'grid-data.ts'), output, 'utf-8');
console.log(`Written ${worldGrid.length} entries to server/src/grid-data.ts`);
