// ─── Cloud Provider Types ─────────────────────────────────────

export type CloudProvider = 'AWS' | 'AZURE' | 'GCP';
export type Environment = 'PRODUCTION' | 'STAGING' | 'DEVELOPMENT' | 'SANDBOX' | 'UNKNOWN';

export interface CloudCredentials {
  provider: CloudProvider;
  accountId: string;
  region?: string;
  accessKeyId?: string;
  secretAccessKey?: string;
  tenantId?: string;
  clientId?: string;
  clientSecret?: string;
  projectId?: string;
  serviceAccountKey?: string;
}

// ─── Resource Types ───────────────────────────────────────────

export type ResourceType =
  | 'COMPUTE_INSTANCE' | 'COMPUTE_VM' | 'COMPUTE_CONTAINER' | 'COMPUTE_CLUSTER'
  | 'STORAGE_BLOB' | 'STORAGE_BLOCK' | 'STORAGE_FILE' | 'STORAGE_ARCHIVE'
  | 'DATABASE_RELATIONAL' | 'DATABASE_NOSQL' | 'DATABASE_CACHE' | 'DATABASE_ANALYTICS'
  | 'NETWORK_LOAD_BALANCER' | 'NETWORK_VPN' | 'NETWORK_NAT' | 'NETWORK_DNS'
  | 'SERVERLESS_FUNCTION' | 'SERVERLESS_API'
  | 'KUBERNETES_POD' | 'KUBERNETES_DEPLOYMENT' | 'OTHER';

export type ResourceClassification =
  | 'ZOMBIE' | 'IDLE' | 'OVERSIZED' | 'UNATTACHED'
  | 'DUPLICATE' | 'WASTE' | 'EFFICIENT' | 'UNKNOWN';

export interface DiscoveredResource {
  externalId: string;
  name?: string;
  provider: CloudProvider;
  resourceType: ResourceType;
  service: string;
  region: string;
  accountId: string;
  environment: Environment;
  status: 'RUNNING' | 'STOPPED' | 'TERMINATED' | 'UNKNOWN';
  cpuUtilization?: number;
  memoryUtilization?: number;
  networkInBytes?: bigint;
  networkOutBytes?: bigint;
  storageBytes?: bigint;
  lastActivityAt?: Date;
  monthlyCostUsd?: number;
  tags?: Record<string, string>;
  metadata?: Record<string, unknown>;
}

// ─── Zombie / Idle Detection ──────────────────────────────────

export interface WasteDetectionInput {
  resource: DiscoveredResource;
  metricsHistory: ResourceMetrics[];
  scanAge: number; // hours since last activity
}

export interface ResourceMetrics {
  timestamp: Date;
  cpuUtilization: number;
  memoryUtilization: number;
  networkInBytes: number;
  networkOutBytes: number;
  diskReadBytes?: number;
  diskWriteBytes?: number;
  connections?: number;
  requestCount?: number;
}

export interface WasteClassification {
  classification: ResourceClassification;
  confidence: number; // 0-1
  reasons: string[];
  wasteScore: number; // 0-1
  zombieScore: number; // 0-1
  idleScore: number; // 0-1
  estimatedMonthlyWasteUsd: number;
}

// ─── Optimization Types ───────────────────────────────────────

export type OptimizationType =
  | 'DOWNSIZE' | 'STOP' | 'TERMINATE' | 'PAUSE_SCHEDULE'
  | 'DELETE' | 'ARCHIVE' | 'RIGHTSIZE' | 'MIGRATE' | 'CONSOLIDATE';

export interface OptimizationDecision {
  resourceId: string;
  action: OptimizationType;
  strategy: string;
  confidence: number; // 0-1
  reasoning: string;
  estimatedSavings: {
    monthlyCostUsd: number;
    carbonSavedKg: number;
    storageFreedGb?: number;
  };
  requiresApproval: boolean;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export interface OptimizationExecution {
  actionId: string;
  success: boolean;
  result?: unknown;
  error?: string;
  rollbackAvailable: boolean;
  executedAt: Date;
}

// ─── Guardrails ───────────────────────────────────────────────

export interface GuardrailCheck {
  action: OptimizationType;
  resource: DiscoveredResource;
  environment: Environment;
  provider: CloudProvider;
}

export interface GuardrailResult {
  passed: boolean;
  violations: GuardrailViolation[];
  warnings: string[];
}

export interface GuardrailViolation {
  rule: string;
  severity: 'BLOCK' | 'WARN';
  message: string;
  details?: unknown;
}

// ─── Sustainability ───────────────────────────────────────────

export interface SustainabilityMetrics {
  carbonSavedKg: number;
  costSavedUsd: number;
  treesEquivalent: number;
  storageFreedGb: number;
  computeHoursSaved: number;
  waterSavedLiters: number;
}

export interface DailyReport {
  date: Date;
  period: string;
  resourcesScanned: number;
  wasteFound: {
    zombies: number;
    idle: number;
    oversized: number;
    unattached: number;
  };
  actions: {
    attempted: number;
    succeeded: number;
    failed: number;
    blocked: number;
  };
  savings: SustainabilityMetrics;
  byProvider: Record<CloudProvider, {
    resourcesScanned: number;
    wasteFound: number;
    costSavedUsd: number;
    carbonSavedKg: number;
  }>;
  topSavings: Array<{
    resourceId: string;
    resourceName: string;
    provider: CloudProvider;
    action: string;
    savingsUsd: number;
  }>;
  summary: string;
}

// ─── Discovery Provider Interface ─────────────────────────────

export interface CloudDiscoveryProvider {
  readonly provider: CloudProvider;

  discoverResources(accountId: string, region: string): Promise<DiscoveredResource[]>;
  getResourceMetrics(externalId: string, region: string, hours: number): Promise<ResourceMetrics[]>;
  estimateCost(resourceId: string, region: string): Promise<number>;

  stopInstance(resourceId: string, region: string): Promise<void>;
  terminateInstance(resourceId: string, region: string): Promise<void>;
  resizeInstance(resourceId: string, region: string, targetType: string): Promise<void>;
  deleteResource(resourceId: string, region: string): Promise<void>;
  pauseSchedule(resourceId: string, region: string): Promise<void>;
}

// ─── API Types ────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface DashboardStats {
  totalResourcesTracked: number;
  wasteResourcesDetected: number;
  actionsExecutedToday: number;
  costSavedTodayUsd: number;
  costSavedMonthUsd: number;
  carbonSavedMonthKg: number;
  lastScanAt: Date | null;
  lastOptimizationAt: Date | null;
  zombieCount: number;
  idleCount: number;
  oversizedCount: number;
}
