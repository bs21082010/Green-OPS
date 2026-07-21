import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function seed() {
  console.log('Seeding GreenOps Engine v2...\n');
  const awsDev = await prisma.cloudAccount.create({ data: { provider: 'AWS', accountId: '123456789012', accountName: 'AWS Development', environment: 'DEVELOPMENT' } });
  const awsStaging = await prisma.cloudAccount.create({ data: { provider: 'AWS', accountId: '987654321098', accountName: 'AWS Staging', environment: 'STAGING' } });
  const azureDev = await prisma.cloudAccount.create({ data: { provider: 'AZURE', accountId: 'sub-demo-001', accountName: 'Azure Dev Team', environment: 'DEVELOPMENT' } });
  const gcpSandbox = await prisma.cloudAccount.create({ data: { provider: 'GCP', accountId: 'gcp-sandbox-001', accountName: 'GCP Sandbox', environment: 'SANDBOX' } });
  const awsProd = await prisma.cloudAccount.create({ data: { provider: 'AWS', accountId: '111222333444', accountName: 'AWS Production', environment: 'PRODUCTION' } });
  console.log('  5 cloud accounts');
  const rd = [
    { a: awsDev, n: 'zombie-web-server-01', t: 'COMPUTE_INSTANCE', s: 'ec2', r: 'us-east-1', c: 'ZOMBIE', w: 0.95, z: 0.95, i: 0, cost: 120, cpu: 0.3, co2: 18.5, e: 4.2, g: 35 },
    { a: awsDev, n: 'idle-cron-worker-02', t: 'COMPUTE_INSTANCE', s: 'ec2', r: 'us-east-1', c: 'IDLE', w: 0.72, z: 0.2, i: 0.72, cost: 85, cpu: 3.1, co2: 12.8, e: 3.1, g: 35 },
    { a: awsDev, n: 'orphaned-ebs-vol-03', t: 'STORAGE_BLOCK', s: 'ebs', r: 'us-east-1', c: 'UNATTACHED', w: 0.91, z: 0, i: 0, cost: 28, cpu: null, co2: 4.2, e: 1.0, g: 35 },
    { a: awsDev, n: 'unused-eip-04', t: 'NETWORK_DNS', s: 'ec2', r: 'us-east-1', c: 'UNATTACHED', w: 0.88, z: 0, i: 0, cost: 4, cpu: null, co2: 0.6, e: 0.1, g: 35 },
    { a: awsStaging, n: 'staging-api-01', t: 'COMPUTE_INSTANCE', s: 'ec2', r: 'us-west-2', c: 'IDLE', w: 0.65, z: 0.1, i: 0.65, cost: 95, cpu: 4.2, co2: 14.3, e: 3.5, g: 62 },
    { a: awsStaging, n: 'staging-app-02', t: 'COMPUTE_INSTANCE', s: 'ec2', r: 'us-west-2', c: 'OVERSIZED', w: 0.55, z: 0, i: 0.3, cost: 380, cpu: 11, co2: 57, e: 14.2, g: 62 },
    { a: awsStaging, n: 'staging-test-vm-03', t: 'COMPUTE_INSTANCE', s: 'ec2', r: 'us-west-2', c: 'ZOMBIE', w: 0.92, z: 0.92, i: 0, cost: 65, cpu: 0.1, co2: 9.8, e: 2.4, g: 62 },
    { a: awsStaging, n: 'staging-orphan-disk', t: 'STORAGE_BLOCK', s: 'ebs', r: 'us-west-2', c: 'UNATTACHED', w: 0.85, z: 0, i: 0, cost: 22, cpu: null, co2: 3.3, e: 0.8, g: 62 },
    { a: azureDev, n: 'dev-sandbox-vm-01', t: 'COMPUTE_VM', s: 'compute', r: 'eastus', c: 'ZOMBIE', w: 0.89, z: 0.89, i: 0, cost: 55, cpu: 0.4, co2: 8.3, e: 2.1, g: 32 },
    { a: azureDev, n: 'dev-unused-disk-02', t: 'STORAGE_BLOCK', s: 'disk', r: 'eastus', c: 'UNATTACHED', w: 0.93, z: 0, i: 0, cost: 15, cpu: null, co2: 2.3, e: 0.6, g: 32 },
    { a: azureDev, n: 'dev-old-func-03', t: 'SERVERLESS_FUNCTION', s: 'compute', r: 'eastus', c: 'ZOMBIE', w: 0.80, z: 0.80, i: 0, cost: 8, cpu: 0, co2: 1.2, e: 0.3, g: 32 },
    { a: gcpSandbox, n: 'sandbox-api-server', t: 'COMPUTE_VM', s: 'compute', r: 'us-central1', c: 'IDLE', w: 0.60, z: 0.05, i: 0.60, cost: 42, cpu: 5.5, co2: 6.3, e: 1.8, g: 38 },
    { a: gcpSandbox, n: 'sandbox-test-pods', t: 'KUBERNETES_POD', s: 'compute', r: 'us-central1', c: 'ZOMBIE', w: 0.78, z: 0.78, i: 0, cost: 30, cpu: 0.2, co2: 4.5, e: 1.2, g: 38 },
    { a: awsProd, n: 'prod-primary-api', t: 'COMPUTE_INSTANCE', s: 'ec2', r: 'eu-west-1', c: 'EFFICIENT', w: 0.05, z: 0, i: 0, cost: 520, cpu: 65, co2: 78, e: 19.5, g: 68 },
    { a: awsProd, n: 'prod-database', t: 'DATABASE_RELATIONAL', s: 'rds', r: 'eu-west-1', c: 'EFFICIENT', w: 0.02, z: 0, i: 0, cost: 480, cpu: 42, co2: 72, e: 18, g: 68 },
    { a: awsProd, n: 'prod-cache', t: 'DATABASE_CACHE', s: 'elasticache', r: 'eu-west-1', c: 'EFFICIENT', w: 0.08, z: 0, i: 0, cost: 150, cpu: 30, co2: 22.5, e: 5.6, g: 68 },
  ];
  const resList: any[] = [];
  for (const d of rd) {
    const res = await prisma.cloudResource.create({ data: { externalId: `demo-${d.n}`, name: d.n, provider: d.a.provider, resourceType: d.t, service: d.s, region: d.r, accountId: d.a.accountId, cloudAccountId: d.a.id, environment: d.a.environment, status: d.cpu !== null ? 'RUNNING' : 'STOPPED', classification: d.c, wasteScore: d.w, zombieScore: d.z, idleScore: d.i, cpuUtilization: d.cpu, monthlyCostUsd: d.cost, carbonKgPerMonth: d.co2, energyKwhPerMonth: d.e, greenScore: d.g, regionCarbonIntensity: d.r === 'eu-west-1' ? 180 : d.r === 'us-west-2' ? 210 : d.r === 'us-central1' ? 350 : 380, renewableEnergyPct: d.g } });
    resList.push(res);
  }
  console.log('  16 resources');
  const now = Date.now();
  const acts = [
    { n: 'zombie-web-server-01', t: 'STOP', st: 'COMPLETED', co: 120, c: 18.5, d: 1 },
    { n: 'idle-cron-worker-02', t: 'DOWNSIZE', st: 'COMPLETED', co: 42, c: 6.3, d: 1 },
    { n: 'orphaned-ebs-vol-03', t: 'DELETE', st: 'COMPLETED', co: 28, c: 4.2, d: 2 },
    { n: 'unused-eip-04', t: 'DELETE', st: 'COMPLETED', co: 4, c: 0.6, d: 2 },
    { n: 'staging-api-01', t: 'STOP', st: 'COMPLETED', co: 95, c: 14.3, d: 3 },
    { n: 'staging-app-02', t: 'DOWNSIZE', st: 'BLOCKED', co: 0, c: 0, d: 3 },
    { n: 'staging-test-vm-03', t: 'TERMINATE', st: 'COMPLETED', co: 65, c: 9.8, d: 4 },
    { n: 'staging-orphan-disk', t: 'DELETE', st: 'COMPLETED', co: 22, c: 3.3, d: 5 },
    { n: 'dev-sandbox-vm-01', t: 'STOP', st: 'COMPLETED', co: 55, c: 8.3, d: 5 },
    { n: 'dev-unused-disk-02', t: 'DELETE', st: 'COMPLETED', co: 15, c: 2.3, d: 6 },
    { n: 'dev-old-func-03', t: 'DELETE', st: 'COMPLETED', co: 8, c: 1.2, d: 6 },
    { n: 'sandbox-test-pods', t: 'TERMINATE', st: 'COMPLETED', co: 30, c: 4.5, d: 7 },
  ];
  for (const a of acts) {
    const r = resList.find((x: any) => x.name === a.n);
    if (r) await prisma.optimizationAction.create({ data: { cloudAccountId: r.cloudAccountId, resourceId: r.id, type: a.t, strategy: `Auto ${a.t.toLowerCase()}`, status: a.st, aiDecision: JSON.stringify({ confidence: 0.92 }), aiConfidence: 0.92, guardrailCheck: JSON.stringify({ passed: a.st === 'COMPLETED' }), costSavingUsd: a.co, carbonSavedKg: a.c, executedAt: a.st === 'COMPLETED' ? new Date(now - a.d * 86400000) : null } });
  }
  console.log('  12 optimization actions');

  // ─── GHG Emission Records ───────────────────────────────────
  const accounts = [awsDev, awsStaging, azureDev, gcpSandbox, awsProd];
  const scopes = ['SCOPE_2', 'SCOPE_2', 'SCOPE_2', 'SCOPE_2', 'SCOPE_2', 'SCOPE_3', 'SCOPE_3'];
  const cats = ['electricity', 'electricity', 'electricity', 'cooling', 'cooling', 'transport', 'manufacturing'];
  const depts = ['Engineering', 'Data', 'Platform', 'Platform', 'Engineering', 'Ops', 'Supply'];
  for (let i = 0; i < 7; i++) {
    const acc = accounts[i % 5];
    await prisma.emissionRecord.create({ data: { accountId: acc.id, scope: scopes[i], category: cats[i], carbonKg: [45.2, 32.1, 28.7, 12.4, 88.6, 15.3, 22.1][i], energyKwh: [112, 80, 71, 31, 221, 38, 55][i], region: 'eu-west-1', source: 'calculated', period: '2026-07', department: depts[i], description: `Cloud ${cats[i]} emissions - ${depts[i]}` } });
  }
  console.log('  7 emission records');

  // ─── Carbon Budgets ─────────────────────────────────────────
  const budgetData = [
    { dept: 'Engineering', budget: 5000, used: 3200, hard: true },
    { dept: 'Data', budget: 8000, used: 5400, hard: false },
    { dept: 'Platform', budget: 6000, used: 4800, hard: true },
    { dept: 'Ops', budget: 3000, used: 1200, hard: false },
    { dept: 'Supply', budget: 2000, used: 1800, hard: true },
  ];
  for (const b of budgetData) {
    await prisma.carbonBudget.create({ data: { department: b.dept, name: `${b.dept} Annual`, annualBudgetKg: b.budget, currentUsageKg: b.used, alertThresholdPct: 80, period: '2026', isHardLimit: b.hard } });
  }
  console.log('  5 carbon budgets');

  // ─── Hardware Lifecycle ─────────────────────────────────────
  const hwData = [
    { tag: 'SRV-001', name: 'Dell PowerEdge R740', cat: 'SERVER', mfr: 'Dell', model: 'R740xd', age: 2.1, status: 'ACTIVE', emb: 850, reuse: 0, dept: 'Engineering', loc: 'US-East' },
    { tag: 'SRV-002', name: 'HP ProLiant DL380', cat: 'SERVER', mfr: 'HP', model: 'DL380 Gen10', age: 3.8, status: 'REUSED', emb: 780, reuse: 2, dept: 'Data', loc: 'EU-West' },
    { tag: 'SRV-003', name: 'Lenovo ThinkSystem SR650', cat: 'SERVER', mfr: 'Lenovo', model: 'SR650 V2', age: 1.2, status: 'ACTIVE', emb: 920, reuse: 0, dept: 'Platform', loc: 'US-West' },
    { tag: 'NET-001', name: 'Cisco Nexus 9300', cat: 'NETWORK', mfr: 'Cisco', model: 'N9K-C9336C', age: 4.5, status: 'REFURBISHED', emb: 320, reuse: 1, dept: 'Ops', loc: 'EU-West' },
    { tag: 'NET-002', name: 'Arista 7280R', cat: 'NETWORK', mfr: 'Arista', model: '7280R3', age: 0.8, status: 'ACTIVE', emb: 280, reuse: 0, dept: 'Platform', loc: 'US-East' },
    { tag: 'STR-001', name: 'NetApp AFF A400', cat: 'STORAGE', mfr: 'NetApp', model: 'A400', age: 2.5, status: 'ACTIVE', emb: 650, reuse: 0, dept: 'Data', loc: 'US-West' },
    { tag: 'STR-002', name: 'EMC PowerScale F900', cat: 'STORAGE', mfr: 'Dell EMC', model: 'F900', age: 5.1, status: 'RECYCLED', emb: 580, reuse: 0, dept: 'Engineering', loc: 'EU-West' },
    { tag: 'LAP-001', name: 'ThinkPad X1 Carbon', cat: 'END_USER', mfr: 'Lenovo', model: 'X1 G11', age: 1.5, status: 'REUSED', emb: 350, reuse: 1, dept: 'Engineering', loc: 'Remote' },
    { tag: 'LAP-002', name: 'MacBook Pro 16"', cat: 'END_USER', mfr: 'Apple', model: 'MBP-M3', age: 0.5, status: 'ACTIVE', emb: 280, reuse: 0, dept: 'Data', loc: 'Remote' },
    { tag: 'SRV-004', name: 'Dell R650xs', cat: 'SERVER', mfr: 'Dell', model: 'R650xs', age: 6.2, status: 'E_WASTE', emb: 720, reuse: 0, dept: 'Ops', loc: 'US-East' },
  ];
  for (const h of hwData) {
    await prisma.hardwareLifecycle.create({ data: { assetTag: h.tag, name: h.name, category: h.cat, manufacturer: h.mfr, model: h.model, purchaseDate: new Date(Date.now() - h.age * 365 * 86400000), purchaseCost: Math.round(2000 + Math.random() * 8000), estimatedLifespanYears: 4, currentAge: h.age, status: h.status, embodiedCarbonKg: h.emb, reuseCount: h.reuse, recycledKg: h.status === 'RECYCLED' ? 45 : 0, eWasteKg: h.status === 'E_WASTE' ? 38 : 0, department: h.dept, location: h.loc } });
  }
  console.log('  10 hardware assets');

  // ─── Compliance Reports ─────────────────────────────────────
  await prisma.complianceReport.create({ data: { framework: 'CSRD', period: '2026-Q2', title: 'CSRD Q2 2026 ESG Disclosure', summary: 'Full EU Corporate Sustainability Reporting Directive compliance report covering Scope 1/2/3 emissions, renewable energy usage, and circular economy metrics.', totalScope1Kg: 0, totalScope2Kg: 244.3, totalScope3Kg: 37.4, totalCarbonKg: 281.7, totalRenewablePct: 45.2, reductionPct: 12.8, complianceStatus: 'READY', htmlContent: null } });
  await prisma.complianceReport.create({ data: { framework: 'SEC_CLIMATE', period: '2026-ANNUAL', title: 'SEC Climate Disclosure 2026', summary: 'SEC-mandated climate risk assessment and emissions disclosure for fiscal year 2026.', totalScope1Kg: 0, totalScope2Kg: 244.3, totalScope3Kg: 37.4, totalCarbonKg: 281.7, totalRenewablePct: 45.2, reductionPct: 12.8, complianceStatus: 'DRAFT', htmlContent: null } });
  await prisma.complianceReport.create({ data: { framework: 'TCFD', period: '2026-Q2', title: 'TCFD Climate Risk Report', summary: 'Task Force on Climate-related Financial Disclosures report covering governance, strategy, risk management, and metrics.', totalScope1Kg: 0, totalScope2Kg: 244.3, totalScope3Kg: 37.4, totalCarbonKg: 281.7, totalRenewablePct: 45.2, reductionPct: 12.8, complianceStatus: 'READY', htmlContent: null } });
  console.log('  3 compliance reports');

  // ─── Deployment Gates ───────────────────────────────────────
  const gateData = [
    { proj: 'payment-service', branch: 'main', commit: 'a1b2c3d', score: 92, carbon: 0.8, rec: 'APPROVE', reasons: '["Low carbon footprint","Green region selected"]' },
    { proj: 'ml-training-pipeline', branch: 'feat/gpu', commit: 'e4f5g6h', score: 25, carbon: 45.2, rec: 'BLOCK', reasons: '["Carbon budget exceeded","High-GPU region","No carbon offset plan"]' },
    { proj: 'web-frontend', branch: 'main', commit: 'i7j8k9l', score: 85, carbon: 1.2, rec: 'APPROVE', reasons: '["Efficient container","Low resource profile"]' },
    { proj: 'data-pipeline', branch: 'staging', commit: 'm0n1o2p', score: 55, carbon: 12.5, rec: 'WARN', reasons: '["Moderate carbon impact","Consider green region"]' },
    { proj: 'auth-service', branch: 'main', commit: 'q3r4s5t', score: 78, carbon: 2.1, rec: 'APPROVE', reasons: '["Within carbon budget","Serverless preferred"]' },
    { proj: 'batch-processor', branch: 'feat/v2', commit: 'u6v7w8x', score: 15, carbon: 88.7, rec: 'BLOCK', reasons: '["Exceeds carbon budget by 300%","Production deployment blocked","No energy efficiency plan"]' },
  ];
  for (const g of gateData) {
    await prisma.deploymentGate.create({ data: { projectName: g.proj, branch: g.branch, commitSha: g.commit, carbonScore: g.score, estimatedCarbonKg: g.carbon, recommendation: g.rec, reasons: g.reasons, deployed: g.rec === 'APPROVE' } });
  }
  console.log('  6 deployment gates');

  // ─── Sustainability Scores ──────────────────────────────────
  const scoreData = [
    { dept: 'Engineering', overall: 72, energy: 68, carbon: 75, waste: 80, circular: 65, compliance: 78, rank: 2 },
    { dept: 'Data', overall: 58, energy: 55, carbon: 60, waste: 52, circular: 50, compliance: 70, rank: 4 },
    { dept: 'Platform', overall: 81, energy: 85, carbon: 78, waste: 76, circular: 82, compliance: 85, rank: 1 },
    { dept: 'Ops', overall: 65, energy: 62, carbon: 68, waste: 70, circular: 55, compliance: 72, rank: 3 },
    { dept: 'Supply', overall: 45, energy: 40, carbon: 42, waste: 48, circular: 60, compliance: 50, rank: 5 },
  ];
  for (const s of scoreData) {
    await prisma.sustainabilityScore.create({ data: { department: s.dept, period: '2026-Q2', overallScore: s.overall, energyScore: s.energy, carbonScore: s.carbon, wasteScore: s.waste, circularScore: s.circular, complianceScore: s.compliance, rank: s.rank } });
  }
  console.log('  5 sustainability scores');

  // ─── Workload Placements ────────────────────────────────────
  const wpData = [
    { acc: awsProd, name: 'payment-api', type: 'container', cur: 'eu-west-1', opt: 'eu-north-1', curCo: 78, optCo: 4.8, save: 73.2 },
    { acc: awsProd, name: 'batch-etl', type: 'batch', cur: 'eu-west-1', opt: 'eu-north-1', curCo: 45, optCo: 2.7, save: 42.3 },
    { acc: awsStaging, name: 'staging-tests', type: 'vm', cur: 'us-west-2', opt: 'us-west-2', curCo: 14.3, optCo: 14.3, save: 0 },
    { acc: gcpSandbox, name: 'ml-training', type: 'container', cur: 'us-central1', opt: 'eu-north-1', curCo: 120, optCo: 7.2, save: 112.8 },
  ];
  for (const w of wpData) {
    await prisma.workloadPlacement.create({ data: { accountId: w.acc.id, workloadName: w.name, workloadType: w.type, currentRegion: w.cur, optimalRegion: w.opt, currentCarbonKg: w.curCo, optimalCarbonKg: w.optCo, potentialSavingKg: w.save, status: w.save > 0 ? 'ANALYZED' : 'SKIPPED' } });
  }
  console.log('  4 workload placements');

  // ─── Audit Logs ─────────────────────────────────────────────
  await prisma.auditLog.createMany({ data: [
    { service: 'discovery', action: 'SCAN_COMPLETED', details: JSON.stringify({ resources: 16, waste: 10, duration: 4200 }) },
    { service: 'optimizer', action: 'OPTIMIZATION_CYCLE', details: JSON.stringify({ executed: 11, blocked: 1, savings: 484, carbon: 73.3 }) },
    { service: 'guardrails', action: 'EVALUATION_BLOCKED', details: JSON.stringify({ rule: 'PROD_LOCK', resource: 'staging-app-02' }) },
    { service: 'reporter', action: 'COMPLIANCE_REPORT', details: JSON.stringify({ framework: 'CSRD', period: '2026-Q2' }) },
    { service: 'scheduler', action: 'CARBON_SCHEDULE', details: JSON.stringify({ workloads: 2, moved: 0 }) },
    { service: 'circular', action: 'HARDWARE_AUDIT', details: JSON.stringify({ assets: 10, reused: 2, recycled: 1, ewaste: 1 }) },
  ] });
  console.log('  6 audit logs');

  console.log('\nSeed complete! All 14 models populated.');
}
seed().catch(console.error).finally(() => prisma.$disconnect());
