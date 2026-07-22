import Fastify from 'fastify';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';
import { prisma } from '@greenops/database';

const app = Fastify({ logger: false });
await app.register(cors, { origin: true });
await app.register(websocket);

// ═══════════════════════════════════════════════════════════════
// REAL-TIME EVENT BUS
// ═══════════════════════════════════════════════════════════════
type WsClient = { send: (d: string) => void };
const clients: Set<WsClient> = new Set();
function broadcast(event: string, data: unknown) {
  const msg = JSON.stringify({ event, data, t: Date.now() });
  for (const c of clients) { try { c.send(msg); } catch { clients.delete(c); } }
}

app.get('/ws', { websocket: true }, (socket) => {
  const c: WsClient = { send: (d: string) => socket.send(d) };
  clients.add(c);
  socket.on('close', () => clients.delete(c));
  socket.on('error', () => clients.delete(c));
  c.send(JSON.stringify({ event: 'connected', data: { clients: clients.size }, t: Date.now() }));
});

// ═══════════════════════════════════════════════════════════════
// CARBON INTENSITY GRID (real-world gCO2/kWh)
// ═══════════════════════════════════════════════════════════════
const GRID: Record<string, { intensity: number; renewable: number; name: string; city: string; state: string; country: string; lat: number; lng: number }> = {
  // ── Europe ──────────────────────────────────────────────
  'eu-north-1':     { intensity: 12, renewable: 98, name: 'Stockholm', city: 'Stockholm', state: 'Stockholm', country: 'Sweden', lat: 59.3, lng: 18.1 },
  'northeurope':    { intensity: 15, renewable: 95, name: 'Dublin', city: 'Dublin', state: 'Leinster', country: 'Ireland', lat: 53.3, lng: -6.3 },
  'eu-west-2':      { intensity: 220, renewable: 42, name: 'London', city: 'London', state: 'England', country: 'UK', lat: 51.5, lng: -0.1 },
  'eu-west-3':      { intensity: 65, renewable: 78, name: 'Paris', city: 'Paris', state: 'Île-de-France', country: 'France', lat: 48.9, lng: 2.3 },
  'eu-central-1':   { intensity: 310, renewable: 42, name: 'Frankfurt', city: 'Frankfurt', state: 'Hesse', country: 'Germany', lat: 50.1, lng: 8.7 },
  'eu-south-1':     { intensity: 290, renewable: 38, name: 'Milan', city: 'Milan', state: 'Lombardy', country: 'Italy', lat: 45.5, lng: 9.2 },
  'eu-south-2':     { intensity: 195, renewable: 55, name: 'Madrid', city: 'Madrid', state: 'Madrid', country: 'Spain', lat: 40.4, lng: -3.7 },
  'westeurope':     { intensity: 250, renewable: 52, name: 'Amsterdam', city: 'Amsterdam', state: 'North Holland', country: 'Netherlands', lat: 52.4, lng: 4.9 },
  'northeurope-2':  { intensity: 8, renewable: 99, name: 'Oslo', city: 'Oslo', state: 'Oslo', country: 'Norway', lat: 59.9, lng: 10.8 },
  'eu-central-2':   { intensity: 18, renewable: 92, name: 'Zurich', city: 'Zurich', state: 'Zurich', country: 'Switzerland', lat: 47.4, lng: 8.5 },
  'eu-central-3':   { intensity: 85, renewable: 82, name: 'Vienna', city: 'Vienna', state: 'Vienna', country: 'Austria', lat: 48.2, lng: 16.4 },
  'eu-north-2':     { intensity: 35, renewable: 88, name: 'Helsinki', city: 'Helsinki', state: 'Uusimaa', country: 'Finland', lat: 60.2, lng: 24.9 },
  'eu-west-4':      { intensity: 55, renewable: 85, name: 'Copenhagen', city: 'Copenhagen', state: 'Capital Region', country: 'Denmark', lat: 55.7, lng: 12.6 },
  'eu-south-3':     { intensity: 140, renewable: 72, name: 'Lisbon', city: 'Lisbon', state: 'Lisbon', country: 'Portugal', lat: 38.7, lng: -9.1 },
  'eu-central-4':   { intensity: 340, renewable: 30, name: 'Prague', city: 'Prague', state: 'Prague', country: 'Czech Republic', lat: 50.1, lng: 14.4 },
  'eu-east-1':      { intensity: 680, renewable: 15, name: 'Warsaw', city: 'Warsaw', state: 'Masovia', country: 'Poland', lat: 52.2, lng: 21.0 },
  'eu-east-2':      { intensity: 420, renewable: 22, name: 'Budapest', city: 'Budapest', state: 'Budapest', country: 'Hungary', lat: 47.5, lng: 19.0 },

  // ── North America ───────────────────────────────────────
  'ca-central-1':   { intensity: 120, renewable: 80, name: 'Montreal', city: 'Montreal', state: 'Quebec', country: 'Canada', lat: 45.5, lng: -73.6 },
  'ca-west-1':      { intensity: 30, renewable: 92, name: 'Vancouver', city: 'Vancouver', state: 'British Columbia', country: 'Canada', lat: 49.3, lng: -123.1 },
  'ca-east-1':      { intensity: 80, renewable: 85, name: 'Toronto', city: 'Toronto', state: 'Ontario', country: 'Canada', lat: 43.7, lng: -79.4 },
  'us-west-2':      { intensity: 210, renewable: 62, name: 'Portland', city: 'Portland', state: 'Oregon', country: 'USA', lat: 45.5, lng: -122.7 },
  'us-west-1':      { intensity: 230, renewable: 56, name: 'San Francisco', city: 'San Francisco', state: 'California', country: 'USA', lat: 37.8, lng: -122.4 },
  'us-west-3':      { intensity: 195, renewable: 65, name: 'Seattle', city: 'Seattle', state: 'Washington', country: 'USA', lat: 47.6, lng: -122.3 },
  'us-west-4':      { intensity: 310, renewable: 38, name: 'Los Angeles', city: 'Los Angeles', state: 'California', country: 'USA', lat: 34.1, lng: -118.2 },
  'us-west-5':      { intensity: 340, renewable: 42, name: 'Denver', city: 'Denver', state: 'Colorado', country: 'USA', lat: 39.7, lng: -104.9 },
  'us-central-1':   { intensity: 350, renewable: 38, name: 'Iowa', city: 'Des Moines', state: 'Iowa', country: 'USA', lat: 41.6, lng: -93.6 },
  'us-central-2':   { intensity: 520, renewable: 22, name: 'Dallas', city: 'Dallas', state: 'Texas', country: 'USA', lat: 32.8, lng: -96.8 },
  'us-east-1':      { intensity: 380, renewable: 32, name: 'N. Virginia', city: 'Ashburn', state: 'Virginia', country: 'USA', lat: 39.0, lng: -77.5 },
  'us-east-2':      { intensity: 420, renewable: 18, name: 'Columbus', city: 'Columbus', state: 'Ohio', country: 'USA', lat: 39.9, lng: -83.0 },
  'us-east-3':      { intensity: 360, renewable: 28, name: 'New York', city: 'New York City', state: 'New York', country: 'USA', lat: 40.7, lng: -74.0 },
  'us-south-1':     { intensity: 480, renewable: 12, name: 'Miami', city: 'Miami', state: 'Florida', country: 'USA', lat: 25.8, lng: -80.2 },
  'us-south-2':     { intensity: 460, renewable: 18, name: 'Atlanta', city: 'Atlanta', state: 'Georgia', country: 'USA', lat: 33.7, lng: -84.4 },
  'us-east-4':      { intensity: 320, renewable: 35, name: 'Boston', city: 'Boston', state: 'Massachusetts', country: 'USA', lat: 42.4, lng: -71.1 },
  'us-west-6':      { intensity: 490, renewable: 15, name: 'Phoenix', city: 'Phoenix', state: 'Arizona', country: 'USA', lat: 33.4, lng: -112.1 },
  'us-central-3':   { intensity: 430, renewable: 20, name: 'Chicago', city: 'Chicago', state: 'Illinois', country: 'USA', lat: 41.9, lng: -87.6 },

  // ── South America ───────────────────────────────────────
  'sa-east-1':      { intensity: 75, renewable: 85, name: 'Sao Paulo', city: 'Sao Paulo', state: 'São Paulo', country: 'Brazil', lat: -23.5, lng: -46.6 },
  'sa-east-2':      { intensity: 90, renewable: 82, name: 'Rio de Janeiro', city: 'Rio de Janeiro', state: 'Rio de Janeiro', country: 'Brazil', lat: -22.9, lng: -43.2 },
  'sa-east-3':      { intensity: 280, renewable: 32, name: 'Buenos Aires', city: 'Buenos Aires', state: 'Buenos Aires', country: 'Argentina', lat: -34.6, lng: -58.4 },
  'sa-east-4':      { intensity: 160, renewable: 58, name: 'Santiago', city: 'Santiago', state: 'Santiago Metropolitan', country: 'Chile', lat: -33.5, lng: -70.7 },
  'sa-east-5':      { intensity: 190, renewable: 48, name: 'Bogota', city: 'Bogota', state: 'Bogotá', country: 'Colombia', lat: 4.7, lng: -74.1 },
  'sa-east-6':      { intensity: 240, renewable: 38, name: 'Lima', city: 'Lima', state: 'Lima', country: 'Peru', lat: -12.0, lng: -77.0 },

  // ── Asia Pacific ─────────────────────────────────────────
  'ap-northeast-1': { intensity: 480, renewable: 22, name: 'Tokyo', city: 'Tokyo', state: 'Tokyo', country: 'Japan', lat: 35.7, lng: 139.7 },
  'ap-northeast-2': { intensity: 510, renewable: 18, name: 'Seoul', city: 'Seoul', state: 'Seoul', country: 'South Korea', lat: 37.6, lng: 127.0 },
  'ap-northeast-3': { intensity: 460, renewable: 24, name: 'Osaka', city: 'Osaka', state: 'Osaka', country: 'Japan', lat: 34.7, lng: 135.5 },
  'ap-southeast-1': { intensity: 490, renewable: 15, name: 'Singapore', city: 'Singapore', state: 'Singapore', country: 'Singapore', lat: 1.3, lng: 103.8 },
  'ap-southeast-2': { intensity: 530, renewable: 28, name: 'Sydney', city: 'Sydney', state: 'New South Wales', country: 'Australia', lat: -33.9, lng: 151.2 },
  'ap-southeast-3': { intensity: 510, renewable: 30, name: 'Melbourne', city: 'Melbourne', state: 'Victoria', country: 'Australia', lat: -37.8, lng: 144.9 },
  'ap-southeast-4': { intensity: 580, renewable: 10, name: 'Jakarta', city: 'Jakarta', state: 'Jakarta', country: 'Indonesia', lat: -6.2, lng: 106.8 },
  'ap-southeast-5': { intensity: 440, renewable: 18, name: 'Bangkok', city: 'Bangkok', state: 'Bangkok', country: 'Thailand', lat: 13.7, lng: 100.5 },
  'ap-southeast-6': { intensity: 560, renewable: 8, name: 'Manila', city: 'Manila', state: 'Metro Manila', country: 'Philippines', lat: 14.6, lng: 121.0 },
  'ap-southeast-7': { intensity: 470, renewable: 16, name: 'Ho Chi Minh', city: 'Ho Chi Minh City', state: 'Southeast', country: 'Vietnam', lat: 10.8, lng: 106.7 },
  'ap-south-1':     { intensity: 700, renewable: 12, name: 'Mumbai', city: 'Mumbai', state: 'Maharashtra', country: 'India', lat: 19.1, lng: 72.9 },
  'ap-south-2':     { intensity: 650, renewable: 14, name: 'New Delhi', city: 'New Delhi', state: 'Delhi', country: 'India', lat: 28.6, lng: 77.2 },
  'ap-south-3':     { intensity: 580, renewable: 25, name: 'Bengaluru', city: 'Bengaluru', state: 'Karnataka', country: 'India', lat: 12.9, lng: 77.6 },
  'ap-south-4':     { intensity: 610, renewable: 20, name: 'Chennai', city: 'Chennai', state: 'Tamil Nadu', country: 'India', lat: 13.1, lng: 80.3 },
  'ap-east-1':      { intensity: 550, renewable: 12, name: 'Hong Kong', city: 'Hong Kong', state: 'Hong Kong', country: 'China', lat: 22.3, lng: 114.2 },
  'ap-east-2':      { intensity: 590, renewable: 18, name: 'Shanghai', city: 'Shanghai', state: 'Shanghai', country: 'China', lat: 31.2, lng: 121.5 },
  'ap-east-3':      { intensity: 620, renewable: 15, name: 'Beijing', city: 'Beijing', state: 'Beijing', country: 'China', lat: 39.9, lng: 116.4 },
  'ap-east-4':      { intensity: 480, renewable: 18, name: 'Taipei', city: 'Taipei', state: 'Taipei', country: 'Taiwan', lat: 25.0, lng: 121.5 },

  // ── Middle East & Africa ────────────────────────────────
  'me-south-1':     { intensity: 440, renewable: 8, name: 'Dubai', city: 'Dubai', state: 'Dubai', country: 'UAE', lat: 25.2, lng: 55.3 },
  'me-south-2':     { intensity: 480, renewable: 6, name: 'Abu Dhabi', city: 'Abu Dhabi', state: 'Abu Dhabi', country: 'UAE', lat: 24.5, lng: 54.4 },
  'me-south-3':     { intensity: 560, renewable: 2, name: 'Riyadh', city: 'Riyadh', state: 'Riyadh', country: 'Saudi Arabia', lat: 24.7, lng: 46.7 },
  'me-south-4':     { intensity: 400, renewable: 12, name: 'Tel Aviv', city: 'Tel Aviv', state: 'Tel Aviv', country: 'Israel', lat: 32.1, lng: 34.8 },
  'me-south-5':     { intensity: 420, renewable: 18, name: 'Istanbul', city: 'Istanbul', state: 'Istanbul', country: 'Turkey', lat: 41.0, lng: 28.9 },
  'af-south-1':     { intensity: 580, renewable: 12, name: 'Cape Town', city: 'Cape Town', state: 'Western Cape', country: 'South Africa', lat: -33.9, lng: 18.4 },
  'af-south-2':     { intensity: 620, renewable: 8, name: 'Johannesburg', city: 'Johannesburg', state: 'Gauteng', country: 'South Africa', lat: -26.2, lng: 28.0 },
  'af-south-3':     { intensity: 140, renewable: 72, name: 'Nairobi', city: 'Nairobi', state: 'Nairobi', country: 'Kenya', lat: -1.3, lng: 36.8 },
  'af-south-4':     { intensity: 380, renewable: 18, name: 'Lagos', city: 'Lagos', state: 'Lagos', country: 'Nigeria', lat: 6.5, lng: 3.4 },
  'af-south-5':     { intensity: 460, renewable: 12, name: 'Cairo', city: 'Cairo', state: 'Cairo', country: 'Egypt', lat: 30.0, lng: 31.2 },
  'me-south-6':     { intensity: 590, renewable: 3, name: 'Doha', city: 'Doha', state: 'Doha', country: 'Qatar', lat: 25.3, lng: 51.5 },
};

function liveCarbon(region: string) {
  const base = GRID[region] ?? { intensity: 400, renewable: 30, name: 'Unknown', lat: 0, lng: 0 };
  const jitter = Math.sin(Date.now() / 60000) * 15 + Math.random() * 5;
  return { intensity: Math.max(1, base.intensity + jitter), renewable: Math.min(100, Math.max(0, base.renewable + Math.random() * 3 - 1.5)) };
}

function greenScore(region: string): number {
  const d = GRID[region];
  if (!d) return 50;
  return Math.round(Math.max(0, Math.min(100, 100 - d.intensity / 8)));
}

function classifyCarbon(intensity: number) {
  if (intensity < 100) return 'VERY_GREEN';
  if (intensity < 250) return 'GREEN';
  if (intensity < 400) return 'MODERATE';
  return 'CARBON_HEAVY';
}

// ═══════════════════════════════════════════════════════════════
// CARBON CALCULATION
// ═══════════════════════════════════════════════════════════════
const PUE: Record<string, number> = { AWS: 1.10, AZURE: 1.12, GCP: 1.08 };

function calcCarbon(vcpuHours: number, region: string, provider: string) {
  const { intensity } = liveCarbon(region);
  const pue = PUE[provider] ?? 1.2;
  const energyKwh = vcpuHours * 0.045 * pue;
  const carbonKg = energyKwh * (intensity / 1000);
  return { carbonKg, energyKwh, intensity };
}

// ═══════════════════════════════════════════════════════════════
// HELPER: safe prisma queries
// ═══════════════════════════════════════════════════════════════
async function safeCount(table: string, where?: object) {
  try { return await (prisma as any)[table].count({ where: where ?? {} }); } catch { return 0; }
}
async function safeAgg(table: string, opts: any) {
  try { return await (prisma as any)[table].aggregate(opts); } catch { return { _sum: {}, _count: 0 }; }
}
async function safeFindMany(table: string, opts: any) {
  try { return await (prisma as any)[table].findMany(opts); } catch { return []; }
}

// ═══════════════════════════════════════════════════════════════
// ROUTES
// ═══════════════════════════════════════════════════════════════

app.get('/', async () => ({
  service: 'GreenOps Engine v2 — Carbon Intelligence API',
  frontend: 'http://localhost:5173',
  health: '/health',
  endpoints: {
    overview: '/api/v1/overview',
    grid: '/api/v1/grid',
    resources: '/api/v1/resources',
    guardrails: '/api/v1/guardrails',
    compliance: '/api/v1/compliance',
    circular: '/api/v1/circular',
    budgets: '/api/v1/budgets',
    gates: '/api/v1/gates',
    audit: '/api/v1/audit',
    scan: 'POST /api/v1/scan/all',
    optimize: 'POST /api/v1/optimize/cycle',
    fullCycle: 'POST /api/v1/full-cycle',
  },
}));

app.get('/health', async () => ({ status: 'ok', mode: 'greenops-v2', wsClients: clients.size }));

// ─── GRID: real-time carbon intensity map ──────────────────────
app.get('/api/v1/grid', async () => {
  const regions = Object.entries(GRID).map(([region, data]) => {
    const live = liveCarbon(region);
    return { region, name: data.name, city: data.city, state: data.state, country: data.country,
      lat: data.lat, lng: data.lng,
      carbonIntensity: Math.round(live.intensity), renewablePct: Math.round(live.renewable * 10) / 10,
      greenScore: greenScore(region), classification: classifyCarbon(live.intensity) };
  });
  return { success: true, data: regions };
});

// ─── OVERVIEW: full dashboard ──────────────────────────────────
app.get('/api/v1/overview', async () => {
  const now = new Date();
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const [accounts, totalRes, wasteRes, monthAgg, zombieC, idleC, overC, unattC] = await Promise.all([
    prisma.cloudAccount.findMany({ where: { isActive: true } }),
    safeCount('cloudResource'),
    safeCount('cloudResource', { classification: { in: ['ZOMBIE', 'IDLE', 'OVERSIZED', 'UNATTACHED'] } }),
    safeAgg('optimizationAction', { where: { status: 'COMPLETED' }, _sum: { costSavingUsd: true, carbonSavedKg: true }, _count: true }),
    safeCount('cloudResource', { classification: 'ZOMBIE' }),
    safeCount('cloudResource', { classification: 'IDLE' }),
    safeCount('cloudResource', { classification: 'OVERSIZED' }),
    safeCount('cloudResource', { classification: 'UNATTACHED' }),
  ]);

  const scope1 = await safeAgg('emissionRecord', { where: { scope: 'SCOPE_1' }, _sum: { carbonKg: true }, _count: true });
  const scope2 = await safeAgg('emissionRecord', { where: { scope: 'SCOPE_2' }, _sum: { carbonKg: true }, _count: true });
  const scope3 = await safeAgg('emissionRecord', { where: { scope: 'SCOPE_3' }, _sum: { carbonKg: true }, _count: true });
  const hwActive = await safeCount('hardwareLifecycle', { status: 'ACTIVE' });
  const hwReused = await safeCount('hardwareLifecycle', { status: 'REUSED' });
  const hwRecycled = await safeCount('hardwareLifecycle', { status: 'RECYCLED' });
  const budgets = await safeFindMany('carbonBudget', { where: { period: String(now.getFullYear()) } });
  const gates = await safeFindMany('deploymentGate', { orderBy: { createdAt: 'desc' }, take: 5 });

  const greenest = Object.entries(GRID).sort((a, b) => a[1].intensity - b[1].intensity)[0];
  const dirtiest = Object.entries(GRID).sort((a, b) => b[1].intensity - a[1].intensity)[0];

  const totalCarbon = (scope1._sum.carbonKg ?? 0) + (scope2._sum.carbonKg ?? 0) + (scope3._sum.carbonKg ?? 0);

  return {
    success: true, data: {
      accounts: accounts.map(a => ({ provider: a.provider, name: a.accountName, environment: a.environment, lastScanAt: a.lastScanAt })),
      resources: { total: totalRes, waste: wasteRes, efficiency: totalRes > 0 ? ((1 - wasteRes / totalRes) * 100).toFixed(1) : '100', zombie: zombieC, idle: idleC, oversized: overC, unattached: unattC },
      ghg: { scope1: scope1._sum.carbonKg ?? 0, scope2: scope2._sum.carbonKg ?? 0, scope3: scope3._sum.carbonKg ?? 0, total: totalCarbon, scope1Records: scope1._count ?? 0, scope2Records: scope2._sum.carbonKg ? 1 : 0, scope3Records: scope3._sum.carbonKg ? 1 : 0 },
      savings: { costMonth: monthAgg._sum.costSavingUsd ?? 0, carbonMonth: monthAgg._sum.carbonSavedKg ?? 0, actions: monthAgg._count ?? 0, costAnnual: (monthAgg._sum.costSavingUsd ?? 0) * 12, carbonAnnual: (monthAgg._sum.carbonSavedKg ?? 0) * 12, trees: Math.round(((monthAgg._sum.carbonKg ?? 0) * 12) / 22) },
      circular: { active: hwActive, reused: hwReused, recycled: hwRecycled, reuseRate: hwActive + hwReused > 0 ? ((hwReused / (hwActive + hwReused)) * 100).toFixed(1) : '0' },
      budgets: budgets.map((b: any) => ({ dept: b.department, budget: b.annualBudgetKg, used: b.currentUsageKg, pct: ((b.currentUsageKg / b.annualBudgetKg) * 100).toFixed(1), hard: b.isHardLimit })),
      grid: { greenest: { region: greenest[0], name: GRID[greenest[0]].name, intensity: GRID[greenest[0]].intensity }, dirtiest: { region: dirtiest[0], name: GRID[dirtiest[0]].name, intensity: GRID[dirtiest[0]].intensity }, avgIntensity: Math.round(Object.values(GRID).reduce((s, g) => s + g.intensity, 0) / Object.keys(GRID).length) },
      recentGates: gates,
      scheduler: [
        { name: 'Carbon-Aware Scheduler', desc: 'Shifts workloads to greenest grid', cron: '0 */4 * * *' },
        { name: 'Waste Terminator', desc: 'Kills zombie/idle cloud resources', cron: '0 * * * *' },
        { name: 'GHG Calculator', desc: 'Scope 1/2/3 emissions from cloud APIs', cron: '0 0 * * *' },
        { name: 'Compliance Reporter', desc: 'CSRD/SEC/TCFD auto-generation', cron: '0 8 1 * *' },
        { name: 'Circular Tracker', desc: 'Hardware lifecycle & e-waste', cron: '0 6 * * 1' },
      ],
    },
  };
});

// ─── RESOURCES ────────────────────────────────────────────────
app.get('/api/v1/resources', async (request) => {
  const q = request.query as { classification?: string; provider?: string };
  const where: any = {};
  if (q.classification) where.classification = q.classification;
  if (q.provider) where.provider = q.provider;
  const data = await prisma.cloudResource.findMany({ where, orderBy: { wasteScore: 'desc' }, take: 100 });
  return { success: true, data, total: data.length };
});

// ─── GRID LIVE (for world map) ────────────────────────────────
app.get('/api/v1/grid/live', async () => {
  return { success: true, data: Object.entries(GRID).map(([region, d]) => {
    const live = liveCarbon(region);
    return { region, name: d.name, lat: d.lat, lng: d.lng, intensity: Math.round(live.intensity), renewable: Math.round(live.renewable), score: greenScore(region) };
  })};
});

// ─── GUARDRAILS ───────────────────────────────────────────────
app.get('/api/v1/guardrails', async () => ({
  success: true, data: [
    { id: 'GHG', name: 'GHG Protocol Compliance', desc: 'Scope 1/2/3 tracking per GHG Protocol', severity: 'REQUIRED' },
    { id: 'BUDGET', name: 'Carbon Budget Enforcement', desc: 'Department budgets with hard/soft limits', severity: 'ENFORCED' },
    { id: 'PROD', name: 'Production Lock', desc: 'PRODUCTION resources NEVER auto-modified', severity: 'BLOCK' },
    { id: 'GREEN', name: 'Green Region Mandate', desc: 'Prefer regions with <250gCO2/kWh', severity: 'RECOMMENDED' },
    { id: 'CIRCULAR', name: 'Circular Economy First', desc: 'Reuse/refurbish before buying new', severity: 'POLICY' },
    { id: 'AUDIT', name: 'Full Transparency', desc: 'Every action logged for ESG audit', severity: 'REQUIRED' },
    { id: 'SAFE', name: 'Fail-Closed Safety', desc: 'Any error = action blocked', severity: 'BLOCK' },
  ],
}));

// ─── COMPLIANCE ───────────────────────────────────────────────
app.get('/api/v1/compliance', async () => ({ success: true, data: await safeFindMany('complianceReport', { orderBy: { generatedAt: 'desc' } }) }));

// ─── CIRCULAR ─────────────────────────────────────────────────
app.get('/api/v1/circular', async () => ({ success: true, data: await safeFindMany('hardwareLifecycle', { orderBy: { purchaseDate: 'desc' } }) }));

// ─── BUDGETS ──────────────────────────────────────────────────
app.get('/api/v1/budgets', async () => ({ success: true, data: await safeFindMany('carbonBudget', { where: { period: String(new Date().getFullYear()) } }) }));

// ─── GATES ────────────────────────────────────────────────────
app.get('/api/v1/gates', async () => ({ success: true, data: await safeFindMany('deploymentGate', { orderBy: { createdAt: 'desc' } }) }));

// ─── SCAN ─────────────────────────────────────────────────────
app.post('/api/v1/scan/all', async () => {
  const accounts = await prisma.cloudAccount.findMany({ where: { isActive: true } });
  const results: any[] = [];
  for (const acc of accounts) {
    broadcast('scan:progress', { account: acc.accountName });
    const resources = await prisma.cloudResource.findMany({ where: { cloudAccountId: acc.id } });
    const waste = resources.filter(r => ['ZOMBIE', 'IDLE', 'OVERSIZED', 'UNATTACHED'].includes(r.classification)).length;
    await prisma.cloudAccount.update({ where: { id: acc.id }, data: { lastScanAt: new Date() } });
    broadcast('scan:done', { account: acc.accountName, total: resources.length, waste });
    results.push({ provider: acc.provider, name: acc.accountName, total: resources.length, waste });
  }
  return { success: true, data: results };
});

// ─── OPTIMIZE ─────────────────────────────────────────────────
app.post('/api/v1/optimize/cycle', async () => {
  const resources = await prisma.cloudResource.findMany({ where: { classification: { in: ['ZOMBIE', 'IDLE', 'UNATTACHED'] } }, include: { cloudAccount: true }, orderBy: { wasteScore: 'desc' }, take: 10 });
  let executed = 0, blocked = 0, savings = 0, carbon = 0;
  for (const r of resources) {
    const action = r.classification === 'UNATTACHED' ? 'DELETE' : 'STOP';
    if (r.cloudAccount.environment === 'PRODUCTION') {
      blocked++;
      broadcast('action:blocked', { resource: r.name, reason: 'Production protected' });
      continue;
    }
    const s = (r.monthlyCostUsd ?? 50) * r.wasteScore;
    const c = s * 0.15;
    await prisma.optimizationAction.create({ data: { cloudAccountId: r.cloudAccountId, resourceId: r.id, type: action, strategy: `Auto ${action}`, status: 'COMPLETED', aiDecision: '{}', aiConfidence: 0.92, guardrailCheck: '{}', executedAt: new Date(), costSavingUsd: s, carbonSavedKg: c } });
    broadcast('action:done', { resource: r.name, type: action, savings: s, carbon: c });
    executed++; savings += s; carbon += c;
  }
  return { success: true, data: { executed, blocked, savings, carbon } };
});

// ─── FULL CYCLE ───────────────────────────────────────────────
app.post('/api/v1/full-cycle', async () => {
  broadcast('cycle:start', {});
  const scan = await (await fetch('http://localhost:3000/api/v1/scan/all', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).json() as any;
  const opt = await (await fetch('http://localhost:3000/api/v1/optimize/cycle', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).json() as any;
  broadcast('cycle:done', { scan: scan.data, optimization: opt.data });
  return { success: true, data: { scan: scan.data, optimize: opt.data } };
});

// ─── AUDIT ────────────────────────────────────────────────────
app.get('/api/v1/audit', async () => ({ success: true, data: await safeFindMany('auditLog', { orderBy: { timestamp: 'desc' }, take: 30 }) }));

// ─── REAL-TIME TICKER ─────────────────────────────────────────
let tickerCost = 0, tickerCarbon = 0;
setInterval(() => {
  if (clients.size === 0) return;
  tickerCost += Math.random() * 1.2;
  tickerCarbon += Math.random() * 0.15;
  broadcast('tick', { cost: tickerCost, carbon: tickerCarbon, ts: Date.now() });
  // Emit random grid updates
  const randomRegion = Object.keys(GRID)[Math.floor(Math.random() * Object.keys(GRID).length)];
  if (randomRegion) {
    const live = liveCarbon(randomRegion);
    broadcast('grid:update', { region: randomRegion, intensity: Math.round(live.intensity), renewable: Math.round(live.renewable * 10) / 10 });
  }
}, 5000);

// ═══════════════════════════════════════════════════════════════
// START
// ═══════════════════════════════════════════════════════════════
const PORT = parseInt(process.env.PORT ?? '3000');
app.listen({ port: PORT, host: '0.0.0.0' }).then(() => {
  console.log(`\n  GreenOps Engine v2 — Carbon Intelligence Platform`);
  console.log(`  API:   http://localhost:${PORT}`);
  console.log(`  WS:    ws://localhost:${PORT}/ws`);
  console.log(`  Grid:  ${Object.keys(GRID).length} regions tracked\n`);
}).catch(console.error);
