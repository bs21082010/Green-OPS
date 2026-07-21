const API_BASE = '/api/v1';

async function fetchAPI<T>(path: string, options?: RequestInit, fallback?: T): Promise<T> {
  try {
    const resp = await fetch(`${API_BASE}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
    if (!resp.ok) throw new Error(`API error: ${resp.status}`);
    const json = await resp.json();
    return json.data ?? json;
  } catch {
    if (fallback !== undefined) return fallback;
    throw new Error(`API unavailable: ${path}`);
  }
}

async function fetchRaw<T>(path: string, options?: RequestInit): Promise<T> {
  const resp = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!resp.ok) throw new Error(`API error: ${resp.status}`);
  return resp.json();
}

// ─── Types ───────────────────────────────────────────────────
export interface GridRegion {
  region: string; name: string; lat: number; lng: number;
  carbonIntensity: number; renewablePct: number; greenScore: number;
  classification: string;
}

export interface OverviewData {
  accounts: Array<{ provider: string; name: string; environment: string; lastScanAt: string | null }>;
  resources: { total: number; waste: number; efficiency: string; zombie: number; idle: number; oversized: number; unattached: number };
  ghg: { scope1: number; scope2: number; scope3: number; total: number };
  savings: { costMonth: number; carbonMonth: number; actions: number; costAnnual: number; carbonAnnual: number; trees: number };
  circular: { active: number; reused: number; recycled: number; reuseRate: string };
  budgets: Array<{ dept: string; budget: number; used: number; pct: string; hard: boolean }>;
  grid: { greenest: { region: string; name: string; intensity: number }; dirtiest: { region: string; name: string; intensity: number }; avgIntensity: number };
  recentGates: Array<{ projectName: string; carbonScore: number; recommendation: string; reasons: string }>;
  scheduler: Array<{ name: string; desc: string; cron: string }>;
}

export interface Resource {
  id: string; externalId: string; name: string | null; provider: string; resourceType: string;
  service: string; region: string; environment: string; status: string;
  classification: string; wasteScore: number; zombieScore: number; idleScore: number;
  greenScore: number; monthlyCostUsd: number | null; cpuUtilization: number | null;
  carbonKgPerMonth: number | null; energyKwhPerMonth: number | null;
  regionCarbonIntensity: number | null; renewableEnergyPct: number | null;
}

export interface GuardrailRule {
  id: string; name: string; desc: string; severity: string;
}

export interface ComplianceReport {
  id: string; framework: string; period: string; title: string; summary: string;
  totalScope1Kg: number; totalScope2Kg: number; totalScope3Kg: number; totalCarbonKg: number;
  totalRenewablePct: number; reductionPct: number; complianceStatus: string; generatedAt: string;
}

export interface HardwareAsset {
  id: string; assetTag: string; name: string; category: string; manufacturer: string; model: string;
  purchaseDate: string; currentAge: number; status: string;
  embodiedCarbonKg: number; reuseCount: number; recycledKg: number; eWasteKg: number;
  department: string | null; location: string | null;
}

export interface CarbonBudget {
  id: string; department: string; name: string; annualBudgetKg: number;
  currentUsageKg: number; alertThresholdPct: number; period: string; isHardLimit: boolean;
}

export interface DeploymentGate {
  id: string; projectName: string; branch: string | null; commitSha: string | null;
  carbonScore: number; estimatedCarbonKg: number; recommendation: string;
  reasons: string; deployed: boolean; createdAt: string;
}

export interface SustainabilityScore {
  id: string; department: string; period: string;
  overallScore: number; energyScore: number; carbonScore: number;
  wasteScore: number; circularScore: number; complianceScore: number; rank: number | null;
}

export interface AuditLog {
  id: string; timestamp: string; service: string; action: string; details: string | null;
}

// ─── Mock Data (fallback when API is unavailable) ────────────
const MOCK_RESOURCES: Resource[] = [
  { id: 'r1', externalId: 'i-0a1b2c3d', name: 'web-server-prod-01', provider: 'AWS', resourceType: 'EC2', service: 'Compute', region: 'us-east-1', environment: 'PRODUCTION', status: 'RUNNING', classification: 'EFFICIENT', wasteScore: 0.12, zombieScore: 0.1, idleScore: 0.08, greenScore: 53, monthlyCostUsd: 240, cpuUtilization: 62, carbonKgPerMonth: 171, energyKwhPerMonth: 450, regionCarbonIntensity: 380, renewableEnergyPct: 32 },
  { id: 'r2', externalId: 'i-0e5f6g7h', name: 'batch-worker-01', provider: 'AWS', resourceType: 'EC2', service: 'Compute', region: 'us-east-1', environment: 'DEVELOPMENT', status: 'RUNNING', classification: 'ZOMBIE', wasteScore: 0.96, zombieScore: 0.95, idleScore: 0.9, greenScore: 53, monthlyCostUsd: 180, cpuUtilization: 2, carbonKgPerMonth: 128.6, energyKwhPerMonth: 338, regionCarbonIntensity: 380, renewableEnergyPct: 32 },
  { id: 'r3', externalId: 'i-0i9j8k7l', name: 'cache-cluster-01', provider: 'AWS', resourceType: 'ElastiCache', service: 'Cache', region: 'eu-west-1', environment: 'PRODUCTION', status: 'RUNNING', classification: 'OVERSIZED', wasteScore: 0.72, zombieScore: 0.1, idleScore: 0.3, greenScore: 78, monthlyCostUsd: 520, cpuUtilization: 15, carbonKgPerMonth: 210.6, energyKwhPerMonth: 1120, regionCarbonIntensity: 180, renewableEnergyPct: 68 },
  { id: 'r4', externalId: 'i-0m1n2o3p', name: 'dev-db-instance', provider: 'AWS', resourceType: 'RDS', service: 'Database', region: 'us-west-2', environment: 'DEVELOPMENT', status: 'RUNNING', classification: 'IDLE', wasteScore: 0.82, zombieScore: 0.2, idleScore: 0.85, greenScore: 74, monthlyCostUsd: 90, cpuUtilization: 5, carbonKgPerMonth: 42.5, energyKwhPerMonth: 200, regionCarbonIntensity: 210, renewableEnergyPct: 62 },
  { id: 'r5', externalId: 'vol-0q4r5s6t', name: 'orphaned-data-vol', provider: 'AWS', resourceType: 'EBS', service: 'Storage', region: 'eu-central-1', environment: 'SANDBOX', status: 'STOPPED', classification: 'UNATTACHED', wasteScore: 0.99, zombieScore: 0.1, idleScore: 0.1, greenScore: 61, monthlyCostUsd: 45, cpuUtilization: 0, carbonKgPerMonth: 31.4, energyKwhPerMonth: 145, regionCarbonIntensity: 310, renewableEnergyPct: 42 },
  { id: 'r6', externalId: 'vm-0u7v8w9x', name: 'ml-training-vm', provider: 'AZURE', resourceType: 'VM', service: 'Compute', region: 'eastus', environment: 'STAGING', status: 'RUNNING', classification: 'ZOMBIE', wasteScore: 0.93, zombieScore: 0.92, idleScore: 0.88, greenScore: 53, monthlyCostUsd: 320, cpuUtilization: 3, carbonKgPerMonth: 273.6, energyKwhPerMonth: 720, regionCarbonIntensity: 380, renewableEnergyPct: 32 },
  { id: 'r7', externalId: 'vm-0y1z2a3b', name: 'web-server-staging', provider: 'AZURE', resourceType: 'VM', service: 'Compute', region: 'westeurope', environment: 'STAGING', status: 'RUNNING', classification: 'EFFICIENT', wasteScore: 0.18, zombieScore: 0.1, idleScore: 0.12, greenScore: 69, monthlyCostUsd: 165, cpuUtilization: 55, carbonKgPerMonth: 92.8, energyKwhPerMonth: 372, regionCarbonIntensity: 250, renewableEnergyPct: 52 },
  { id: 'r8', externalId: 'gce-0c4d5e6f', name: 'data-pipeline-worker', provider: 'GCP', resourceType: 'GCE', service: 'Compute', region: 'us-central1', environment: 'DEVELOPMENT', status: 'RUNNING', classification: 'IDLE', wasteScore: 0.78, zombieScore: 0.15, idleScore: 0.8, greenScore: 56, monthlyCostUsd: 110, cpuUtilization: 7, carbonKgPerMonth: 86.6, energyKwhPerMonth: 260, regionCarbonIntensity: 350, renewableEnergyPct: 38 },
  { id: 'r9', externalId: 'snap-0g7h8i9j', name: 'old-ebs-snapshot-001', provider: 'AWS', resourceType: 'Snapshot', service: 'Storage', region: 'ap-southeast-1', environment: 'SANDBOX', status: 'STOPPED', classification: 'UNATTACHED', wasteScore: 0.97, zombieScore: 0.1, idleScore: 0.1, greenScore: 39, monthlyCostUsd: 25, cpuUtilization: 0, carbonKgPerMonth: 27.6, energyKwhPerMonth: 56, regionCarbonIntensity: 490, renewableEnergyPct: 15 },
  { id: 'r10', externalId: 'ip-0k1l2m3n', name: 'elastic-ip-unused', provider: 'AWS', resourceType: 'EIP', service: 'Network', region: 'eu-north-1', environment: 'DEVELOPMENT', status: 'STOPPED', classification: 'UNATTACHED', wasteScore: 0.88, zombieScore: 0.1, idleScore: 0.1, greenScore: 99, monthlyCostUsd: 3.6, cpuUtilization: 0, carbonKgPerMonth: 0.5, energyKwhPerMonth: 1, regionCarbonIntensity: 12, renewableEnergyPct: 98 },
  { id: 'r11', externalId: 'vm-0o4p5q6r', name: 'zombie-dev-box', provider: 'AZURE', resourceType: 'VM', service: 'Compute', region: 'eastus', environment: 'DEVELOPMENT', status: 'RUNNING', classification: 'ZOMBIE', wasteScore: 0.95, zombieScore: 0.94, idleScore: 0.91, greenScore: 53, monthlyCostUsd: 75, cpuUtilization: 1, carbonKgPerMonth: 64.1, energyKwhPerMonth: 169, regionCarbonIntensity: 380, renewableEnergyPct: 32 },
  { id: 'r12', externalId: 'gce-0s7t8u9v', name: 'training-pod-5', provider: 'GCP', resourceType: 'GKE', service: 'Container', region: 'us-east1', environment: 'DEVELOPMENT', status: 'RUNNING', classification: 'ZOMBIE', wasteScore: 0.91, zombieScore: 0.9, idleScore: 0.86, greenScore: 50, monthlyCostUsd: 200, cpuUtilization: 4, carbonKgPerMonth: 180, energyKwhPerMonth: 450, regionCarbonIntensity: 400, renewableEnergyPct: 25 },
  { id: 'r13', externalId: 'vm-0w1x2y3z', name: 'staging-api-svr', provider: 'AZURE', resourceType: 'VM', service: 'Compute', region: 'westeurope', environment: 'STAGING', status: 'RUNNING', classification: 'IDLE', wasteScore: 0.75, zombieScore: 0.1, idleScore: 0.76, greenScore: 69, monthlyCostUsd: 130, cpuUtilization: 8, carbonKgPerMonth: 73.1, energyKwhPerMonth: 293, regionCarbonIntensity: 250, renewableEnergyPct: 52 },
  { id: 'r14', externalId: 'rds-0a4b5c6d', name: 'reporting-db', provider: 'AWS', resourceType: 'RDS', service: 'Database', region: 'us-west-2', environment: 'STAGING', status: 'RUNNING', classification: 'EFFICIENT', wasteScore: 0.22, zombieScore: 0.1, idleScore: 0.15, greenScore: 74, monthlyCostUsd: 195, cpuUtilization: 48, carbonKgPerMonth: 92.1, energyKwhPerMonth: 438, regionCarbonIntensity: 210, renewableEnergyPct: 62 },
  { id: 'r15', externalId: 'gce-0e7f8g9h', name: 'gke-node-pool-3', provider: 'GCP', resourceType: 'GKE', service: 'Container', region: 'us-central1', environment: 'DEVELOPMENT', status: 'RUNNING', classification: 'OVERSIZED', wasteScore: 0.68, zombieScore: 0.1, idleScore: 0.35, greenScore: 56, monthlyCostUsd: 380, cpuUtilization: 22, carbonKgPerMonth: 299.3, energyKwhPerMonth: 900, regionCarbonIntensity: 350, renewableEnergyPct: 38 },
  { id: 'r16', externalId: 'snap-0i1j2k3l', name: 'unused-disk-image', provider: 'GCP', resourceType: 'Disk', service: 'Storage', region: 'us-central1', environment: 'SANDBOX', status: 'STOPPED', classification: 'UNATTACHED', wasteScore: 0.85, zombieScore: 0.1, idleScore: 0.1, greenScore: 56, monthlyCostUsd: 12, cpuUtilization: 0, carbonKgPerMonth: 9.5, energyKwhPerMonth: 28, regionCarbonIntensity: 350, renewableEnergyPct: 38 },
];

const MOCK_GUARDRAILS: GuardrailRule[] = [
  { id: 'GHG', name: 'GHG Protocol Compliance', desc: 'Scope 1/2/3 tracking per GHG Protocol', severity: 'REQUIRED' },
  { id: 'BUDGET', name: 'Carbon Budget Enforcement', desc: 'Department budgets with hard/soft limits', severity: 'ENFORCED' },
  { id: 'PROD', name: 'Production Lock', desc: 'PRODUCTION resources NEVER auto-modified', severity: 'BLOCK' },
  { id: 'GREEN', name: 'Green Region Mandate', desc: 'Prefer regions with <250gCO2/kWh', severity: 'RECOMMENDED' },
  { id: 'CIRCULAR', name: 'Circular Economy First', desc: 'Reuse/refurbish before buying new', severity: 'POLICY' },
  { id: 'AUDIT', name: 'Full Transparency', desc: 'Every action logged for ESG audit', severity: 'REQUIRED' },
  { id: 'SAFE', name: 'Fail-Closed Safety', desc: 'Any error = action blocked', severity: 'BLOCK' },
];

const MOCK_GATES: DeploymentGate[] = [
  { id: 'g1', projectName: 'batch-processor', branch: 'feat/v2', commitSha: 'u6v7w8x', carbonScore: 15, estimatedCarbonKg: 88.7, recommendation: 'BLOCK', reasons: '["Exceeds carbon budget by 300%","Production deployment blocked","No energy efficiency plan"]', deployed: false, createdAt: new Date().toISOString() },
  { id: 'g2', projectName: 'auth-service', branch: 'main', commitSha: 'q3r4s5t', carbonScore: 78, estimatedCarbonKg: 2.1, recommendation: 'APPROVE', reasons: '["Within carbon budget","Serverless preferred"]', deployed: true, createdAt: new Date().toISOString() },
  { id: 'g3', projectName: 'data-pipeline', branch: 'staging', commitSha: 'm0n1o2p', carbonScore: 55, estimatedCarbonKg: 12.5, recommendation: 'WARN', reasons: '["Moderate carbon impact","Consider green region"]', deployed: false, createdAt: new Date().toISOString() },
  { id: 'g4', projectName: 'web-frontend', branch: 'main', commitSha: 'i7j8k9l', carbonScore: 85, estimatedCarbonKg: 1.2, recommendation: 'APPROVE', reasons: '["Efficient container","Low resource profile"]', deployed: true, createdAt: new Date().toISOString() },
  { id: 'g5', projectName: 'ml-training-pipeline', branch: 'feat/gpu', commitSha: 'e4f5g6h', carbonScore: 25, estimatedCarbonKg: 45.2, recommendation: 'BLOCK', reasons: '["Carbon budget exceeded","High-GPU region","No carbon offset plan"]', deployed: false, createdAt: new Date().toISOString() },
];

const MOCK_COMPLIANCE: ComplianceReport[] = [
  { id: 'cr1', framework: 'CSRD', period: '2026-Q2', title: 'CSRD Compliance Report — Q2 2026', summary: 'Full Scope 1/2/3 emission tracking with audit trail for EU CSRD compliance.', totalScope1Kg: 0, totalScope2Kg: 207, totalScope3Kg: 37.4, totalCarbonKg: 244.4, totalRenewablePct: 42, reductionPct: 18.3, complianceStatus: 'READY', generatedAt: new Date().toISOString() },
  { id: 'cr2', framework: 'SEC Climate', period: '2026-H1', title: 'SEC Climate Disclosure — H1 2026', summary: 'Risk assessment of climate-related financial impacts across cloud operations.', totalScope1Kg: 0, totalScope2Kg: 415, totalScope3Kg: 72, totalCarbonKg: 487, totalRenewablePct: 40, reductionPct: 12.5, complianceStatus: 'DRAFT', generatedAt: new Date(Date.now() - 86400000).toISOString() },
  { id: 'cr3', framework: 'TCFD', period: '2026', title: 'TCFD Annual Climate Report — 2026', summary: 'Governance, strategy, risk management, and metrics for climate-related disclosures.', totalScope1Kg: 0, totalScope2Kg: 1240, totalScope3Kg: 210, totalCarbonKg: 1450, totalRenewablePct: 38, reductionPct: 22, complianceStatus: 'SUBMITTED', generatedAt: new Date(Date.now() - 604800000).toISOString() },
];

const MOCK_CIRCULAR: HardwareAsset[] = [
  { id: 'h1', assetTag: 'SRV-001', name: 'Dell PowerEdge R740', category: 'Server', manufacturer: 'Dell', model: 'R740', purchaseDate: '2023-01-15', currentAge: 3.5, status: 'ACTIVE', embodiedCarbonKg: 850, reuseCount: 0, recycledKg: 0, eWasteKg: 0, department: 'Engineering', location: 'DC-01-A42' },
  { id: 'h2', assetTag: 'SRV-002', name: 'HPE ProLiant DL380', category: 'Server', manufacturer: 'HPE', model: 'DL380 Gen10', purchaseDate: '2022-06-01', currentAge: 4.1, status: 'REUSED', embodiedCarbonKg: 780, reuseCount: 1, recycledKg: 0, eWasteKg: 0, department: 'Platform', location: 'DC-02-B15' },
  { id: 'h3', assetTag: 'SW-001', name: 'Cisco Nexus 93180YC', category: 'Switch', manufacturer: 'Cisco', model: 'Nexus 93180YC-FX3', purchaseDate: '2023-03-20', currentAge: 3.3, status: 'ACTIVE', embodiedCarbonKg: 420, reuseCount: 0, recycledKg: 0, eWasteKg: 0, department: 'Platform', location: 'DC-01-A44' },
  { id: 'h4', assetTag: 'STO-001', name: 'Pure Storage FlashArray', category: 'Storage', manufacturer: 'Pure Storage', model: 'FA-X50R3', purchaseDate: '2024-09-10', currentAge: 1.8, status: 'ACTIVE', embodiedCarbonKg: 1200, reuseCount: 0, recycledKg: 0, eWasteKg: 0, department: 'Data', location: 'DC-01-C12' },
  { id: 'h5', assetTag: 'SRV-003', name: 'Dell PowerEdge R650', category: 'Server', manufacturer: 'Dell', model: 'R650', purchaseDate: '2024-01-05', currentAge: 2.5, status: 'ACTIVE', embodiedCarbonKg: 720, reuseCount: 0, recycledKg: 0, eWasteKg: 0, department: 'Engineering', location: 'DC-02-A10' },
  { id: 'h6', assetTag: 'SRV-004', name: 'Supermicro SYS-420GP', category: 'Server', manufacturer: 'Supermicro', model: 'SYS-420GP', purchaseDate: '2021-11-01', currentAge: 4.7, status: 'REFURBISHED', embodiedCarbonKg: 950, reuseCount: 2, recycledKg: 0, eWasteKg: 0, department: null, location: 'DC-01-D08' },
  { id: 'h7', assetTag: 'SW-002', name: 'Arista 7280CR2', category: 'Switch', manufacturer: 'Arista', model: '7280CR2-60', purchaseDate: '2020-08-15', currentAge: 5.9, status: 'RECYCLED', embodiedCarbonKg: 380, reuseCount: 1, recycledKg: 320, eWasteKg: 60, department: null, location: null },
  { id: 'h8', assetTag: 'SRV-005', name: 'Lenovo ThinkSystem SR650', category: 'Server', manufacturer: 'Lenovo', model: 'SR650 V3', purchaseDate: '2024-04-22', currentAge: 2.2, status: 'ACTIVE', embodiedCarbonKg: 690, reuseCount: 0, recycledKg: 0, eWasteKg: 0, department: 'Data', location: 'DC-01-B22' },
];
const MOCK_OVERVIEW: OverviewData = {
  accounts: [
    { provider: 'AWS', name: 'AWS Development', environment: 'DEVELOPMENT', lastScanAt: new Date().toISOString() },
    { provider: 'AWS', name: 'AWS Staging', environment: 'STAGING', lastScanAt: new Date().toISOString() },
    { provider: 'AZURE', name: 'Azure Dev Team', environment: 'DEVELOPMENT', lastScanAt: new Date().toISOString() },
    { provider: 'GCP', name: 'GCP Sandbox', environment: 'SANDBOX', lastScanAt: new Date().toISOString() },
    { provider: 'AWS', name: 'AWS Production', environment: 'PRODUCTION', lastScanAt: new Date().toISOString() },
  ],
  resources: { total: 16, waste: 13, efficiency: '18.8', zombie: 5, idle: 3, oversized: 1, unattached: 4 },
  ghg: { scope1: 0, scope2: 207, scope3: 37.4, total: 244.4 },
  savings: { costMonth: 3111.8, carbonMonth: 467.47, actions: 81, costAnnual: 37341.6, carbonAnnual: 5609.64, trees: 255 },
  circular: { active: 5, reused: 2, recycled: 1, reuseRate: '28.6' },
  budgets: [
    { dept: 'Engineering', budget: 5000, used: 3200, pct: '64.0', hard: true },
    { dept: 'Data', budget: 8000, used: 5400, pct: '67.5', hard: false },
    { dept: 'Platform', budget: 6000, used: 4800, pct: '80.0', hard: true },
    { dept: 'Ops', budget: 3000, used: 1200, pct: '40.0', hard: false },
    { dept: 'Supply', budget: 2000, used: 1800, pct: '90.0', hard: true },
  ],
  grid: {
    greenest: { region: 'eu-north-1', name: 'Stockholm', intensity: 12 },
    dirtiest: { region: 'ap-south-1', name: 'Mumbai', intensity: 700 },
    avgIntensity: 313,
  },
  recentGates: [
    { projectName: 'batch-processor', carbonScore: 15, recommendation: 'BLOCK', reasons: 'Exceeds carbon budget by 300%' },
    { projectName: 'auth-service', carbonScore: 78, recommendation: 'APPROVE', reasons: 'Within carbon budget' },
    { projectName: 'data-pipeline', carbonScore: 55, recommendation: 'WARN', reasons: 'Moderate carbon impact' },
    { projectName: 'web-frontend', carbonScore: 85, recommendation: 'APPROVE', reasons: 'Efficient container' },
    { projectName: 'ml-training-pipeline', carbonScore: 25, recommendation: 'BLOCK', reasons: 'High-GPU region' },
  ],
  scheduler: [
    { name: 'Carbon-Aware Scheduler', desc: 'Shifts workloads to greenest grid', cron: '0 */4 * * *' },
    { name: 'Waste Terminator', desc: 'Kills zombie/idle cloud resources', cron: '0 * * * *' },
    { name: 'GHG Calculator', desc: 'Scope 1/2/3 emissions from cloud APIs', cron: '0 0 * * *' },
    { name: 'Compliance Reporter', desc: 'CSRD/SEC/TCFD auto-generation', cron: '0 8 1 * *' },
    { name: 'Circular Tracker', desc: 'Hardware lifecycle & e-waste', cron: '0 6 * * 1' },
  ],
};

const MOCK_GRID: GridRegion[] = [
  { region: 'eu-north-1', name: 'Stockholm', lat: 59.3, lng: 18.1, carbonIntensity: 12, renewablePct: 98, greenScore: 99, classification: 'VERY_GREEN' },
  { region: 'northeurope', name: 'Ireland', lat: 53.3, lng: -6.3, carbonIntensity: 15, renewablePct: 95, greenScore: 98, classification: 'VERY_GREEN' },
  { region: 'ca-central-1', name: 'Montreal', lat: 45.5, lng: -73.6, carbonIntensity: 120, renewablePct: 80, greenScore: 85, classification: 'GREEN' },
  { region: 'sa-east-1', name: 'Sao Paulo', lat: -23.5, lng: -46.6, carbonIntensity: 75, renewablePct: 85, greenScore: 91, classification: 'VERY_GREEN' },
  { region: 'eu-west-1', name: 'Ireland', lat: 53.3, lng: -6.3, carbonIntensity: 180, renewablePct: 68, greenScore: 78, classification: 'GREEN' },
  { region: 'us-west-2', name: 'Oregon', lat: 45.6, lng: -120.5, carbonIntensity: 210, renewablePct: 62, greenScore: 74, classification: 'GREEN' },
  { region: 'westus2', name: 'Washington', lat: 47.6, lng: -122.3, carbonIntensity: 210, renewablePct: 62, greenScore: 74, classification: 'GREEN' },
  { region: 'westeurope', name: 'Netherlands', lat: 52.4, lng: 4.9, carbonIntensity: 250, renewablePct: 52, greenScore: 69, classification: 'MODERATE' },
  { region: 'eu-central-1', name: 'Frankfurt', lat: 50.1, lng: 8.7, carbonIntensity: 310, renewablePct: 42, greenScore: 61, classification: 'MODERATE' },
  { region: 'us-east-1', name: 'N. Virginia', lat: 39.0, lng: -77.5, carbonIntensity: 380, renewablePct: 32, greenScore: 53, classification: 'MODERATE' },
  { region: 'eastus', name: 'Virginia', lat: 37.4, lng: -79.9, carbonIntensity: 380, renewablePct: 32, greenScore: 53, classification: 'MODERATE' },
  { region: 'ap-northeast-1', name: 'Tokyo', lat: 35.7, lng: 139.7, carbonIntensity: 480, renewablePct: 22, greenScore: 40, classification: 'CARBON_HEAVY' },
  { region: 'ap-southeast-1', name: 'Singapore', lat: 1.3, lng: 103.8, carbonIntensity: 490, renewablePct: 15, greenScore: 39, classification: 'CARBON_HEAVY' },
  { region: 'ap-south-1', name: 'Mumbai', lat: 19.1, lng: 72.9, carbonIntensity: 700, renewablePct: 12, greenScore: 13, classification: 'CARBON_HEAVY' },
];

// ─── API Client ──────────────────────────────────────────────
export const api = {
  getOverview: () => fetchAPI<OverviewData>('/overview', undefined, MOCK_OVERVIEW),
  getResources: (params?: string) => fetchAPI<{ data: Resource[]; total: number }>(`/resources${params ? `?${params}` : ''}`, undefined, { data: MOCK_RESOURCES, total: MOCK_RESOURCES.length }),
  getGrid: () => fetchAPI<GridRegion[]>('/grid', undefined, MOCK_GRID),
  getGuardrails: () => fetchAPI<GuardrailRule[]>('/guardrails', undefined, MOCK_GUARDRAILS),
  getCompliance: () => fetchAPI<ComplianceReport[]>('/compliance', undefined, MOCK_COMPLIANCE),
  getCircular: () => fetchAPI<HardwareAsset[]>('/circular', undefined, MOCK_CIRCULAR),
  getBudgets: () => fetchAPI<CarbonBudget[]>('/budgets'),
  getGates: () => fetchAPI<DeploymentGate[]>('/gates', undefined, MOCK_GATES),
  getAudit: () => fetchAPI<AuditLog[]>('/audit'),
  triggerScan: () => fetchAPI('/scan/all', { method: 'POST', body: '{}' }),
  triggerOptimize: () => fetchAPI('/optimize/cycle', { method: 'POST', body: '{}' }),
  triggerFullCycle: () => fetchAPI('/full-cycle', { method: 'POST', body: '{}' }),
};

// ─── WebSocket ───────────────────────────────────────────────
export type WSEvent = { event: string; data: unknown; t: number };
let ws: WebSocket | null = null;
const wsListeners = new Set<(event: WSEvent) => void>();

export function connectWS(onEvent: (event: WSEvent) => void) {
  wsListeners.add(onEvent);
  if (ws && ws.readyState === WebSocket.OPEN) return;
  const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsPort = import.meta.env.PROD ? '' : ':3000';
  ws = new WebSocket(`${protocol}//${location.hostname}${wsPort}/ws`);
  ws.onmessage = (msg) => {
    try { const e = JSON.parse(msg.data) as WSEvent; for (const l of wsListeners) l(e); } catch {}
  };
  ws.onclose = () => { ws = null; setTimeout(() => connectWS(onEvent), 3000); };
  ws.onerror = () => ws?.close();
}

export function disconnectWS() { ws?.close(); ws = null; wsListeners.clear(); }
