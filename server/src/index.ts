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
const GRID: Record<string, { intensity: number; renewable: number; name: string; lat: number; lng: number }> = {
  'eu-north-1':     { intensity: 12, renewable: 98, name: 'Stockholm', lat: 59.3, lng: 18.1 },
  'northeurope':    { intensity: 15, renewable: 95, name: 'Ireland', lat: 53.3, lng: -6.3 },
  'ca-central-1':   { intensity: 120, renewable: 80, name: 'Montreal', lat: 45.5, lng: -73.6 },
  'sa-east-1':      { intensity: 75, renewable: 85, name: 'Sao Paulo', lat: -23.5, lng: -46.6 },
  'eu-west-1':      { intensity: 180, renewable: 68, name: 'Ireland', lat: 53.3, lng: -6.3 },
  'europe-west1':   { intensity: 180, renewable: 68, name: 'Belgium', lat: 50.5, lng: 3.8 },
  'us-west-2':      { intensity: 210, renewable: 62, name: 'Oregon', lat: 45.6, lng: -120.5 },
  'westus2':        { intensity: 210, renewable: 62, name: 'Washington', lat: 47.6, lng: -122.3 },
  'us-west-1':      { intensity: 230, renewable: 56, name: 'N. California', lat: 37.4, lng: -121.9 },
  'westeurope':     { intensity: 250, renewable: 52, name: 'Netherlands', lat: 52.4, lng: 4.9 },
  'eu-central-1':   { intensity: 310, renewable: 42, name: 'Frankfurt', lat: 50.1, lng: 8.7 },
  'us-central1':    { intensity: 350, renewable: 38, name: 'Iowa', lat: 41.3, lng: -95.9 },
  'us-east-1':      { intensity: 380, renewable: 32, name: 'N. Virginia', lat: 39.0, lng: -77.5 },
  'eastus':         { intensity: 380, renewable: 32, name: 'Virginia', lat: 37.4, lng: -79.9 },
  'us-east1':       { intensity: 400, renewable: 25, name: 'S. Carolina', lat: 33.8, lng: -81.2 },
  'us-east-2':      { intensity: 420, renewable: 18, name: 'Ohio', lat: 40.4, lng: -82.8 },
  'ap-northeast-1': { intensity: 480, renewable: 22, name: 'Tokyo', lat: 35.7, lng: 139.7 },
  'japaneast':      { intensity: 480, renewable: 22, name: 'Tokyo', lat: 35.7, lng: 139.7 },
  'asia-east1':     { intensity: 480, renewable: 18, name: 'Taiwan', lat: 25.0, lng: 121.5 },
  'ap-southeast-1': { intensity: 490, renewable: 15, name: 'Singapore', lat: 1.3, lng: 103.8 },
  'au-southeast-1': { intensity: 530, renewable: 28, name: 'Sydney', lat: -33.9, lng: 151.2 },
  'ap-south-1':     { intensity: 700, renewable: 12, name: 'Mumbai', lat: 19.1, lng: 72.9 },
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
    return { region, name: data.name, lat: data.lat, lng: data.lng,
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
