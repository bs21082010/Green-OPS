const API_BASE = '/api/v1';

async function fetchAPI<T>(path: string, options?: RequestInit): Promise<T> {
  const resp = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!resp.ok) throw new Error(`API error: ${resp.status}`);
  const json = await resp.json();
  return json.data ?? json;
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

// ─── API Client ──────────────────────────────────────────────
export const api = {
  getOverview: () => fetchAPI<OverviewData>('/overview'),
  getResources: (params?: string) => fetchRaw<{ success: boolean; data: Resource[]; total: number }>(`/resources${params ? `?${params}` : ''}`),
  getGrid: () => fetchAPI<GridRegion[]>('/grid'),
  getGuardrails: () => fetchAPI<GuardrailRule[]>('/guardrails'),
  getCompliance: () => fetchAPI<ComplianceReport[]>('/compliance'),
  getCircular: () => fetchAPI<HardwareAsset[]>('/circular'),
  getBudgets: () => fetchAPI<CarbonBudget[]>('/budgets'),
  getGates: () => fetchAPI<DeploymentGate[]>('/gates'),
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
