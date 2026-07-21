import type { Environment, CloudProvider, ResourceClassification, ResourceType } from '../types/index.js';

// ─── Carbon Calculation Constants ─────────────────────────────
// Based on IEA and Cloud Carbon Footprint methodology

export const CARBON_FACTORS = {
  // kg CO2e per kWh by region
  CARBON_INTENSITY_BY_REGION: {
    'us-east-1': 0.42,
    'us-east-2': 0.45,
    'us-west-1': 0.30,
    'us-west-2': 0.28,
    'eu-west-1': 0.33,
    'eu-west-2': 0.28,
    'eu-central-1': 0.35,
    'ap-southeast-1': 0.49,
    'ap-northeast-1': 0.50,
    'ap-south-1': 0.70,
    'sa-east-1': 0.07,
    'ca-central-1': 0.12,
    // Azure regions
    'eastus': 0.42,
    'westus2': 0.28,
    'westeurope': 0.33,
    'northeurope': 0.25,
    'uksouth': 0.28,
    'japaneast': 0.50,
    // GCP regions
    'us-central1': 0.30,
    'us-east1': 0.35,
    'europe-west1': 0.33,
    'asia-east1': 0.48,
    'DEFAULT': 0.45,
  },

  // Power Usage Effectiveness (PUE) by provider
  PUE: {
    AWS: 1.10,
    AZURE: 1.12,
    GCP: 1.08,
    DEFAULT: 1.20,
  },

  // kWh per vCPU hour by instance family
  VCPU_POWER_CONSUMPTION: {
    GENERAL: 0.045,
    COMPUTE: 0.055,
    MEMORY: 0.050,
    STORAGE: 0.030,
    GPU: 0.300,
    DEFAULT: 0.045,
  },

  // kg CO2e per GB stored per month
  STORAGE_CARBON_PER_GB_MONTH: 0.000104,

  // kg CO2e per GB transferred
  NETWORK_CARBON_PER_GB: 0.000381,
} as const;

// ─── Cost Constants ───────────────────────────────────────────

export const COST_ESTIMATES = {
  // Average $/vCPU/hour by provider
  VCPU_COST_PER_HOUR: {
    AWS: 0.046,
    AZURE: 0.048,
    GCP: 0.042,
    DEFAULT: 0.045,
  },
  // Average $/GB/month for storage
  STORAGE_COST_PER_GB_MONTH: {
    AWS: 0.023,
    AZURE: 0.018,
    GCP: 0.020,
    DEFAULT: 0.020,
  },
} as const;

// ─── Waste Detection Thresholds ───────────────────────────────
// CORE HARDCODED GUARDRAIL CONSTANTS

export const WASTE_THRESHOLDS = {
  ZOMBIE: {
    CPU_MAX_PERCENT: 1.0,
    MEMORY_MAX_PERCENT: 5.0,
    NETWORK_MAX_BYTES: 1024 * 1024, // 1MB in period
    MIN_IDLE_DAYS: 14,
    COST_MIN_USD: 5,
  },
  IDLE: {
    CPU_MAX_PERCENT: 5.0,
    MEMORY_MAX_PERCENT: 15.0,
    NETWORK_MAX_BYTES: 10 * 1024 * 1024, // 10MB
    MIN_IDLE_DAYS: 7,
    COST_MIN_USD: 10,
  },
  OVERSIZED: {
    CPU_MAX_UTILIZATION: 20.0,
    MEMORY_MAX_UTILIZATION: 30.0,
    MIN_MONTHLY_COST_USD: 20,
    SIZE_REDUCTION_TARGET: 0.5, // Downsize by at least 50%
  },
  UNATTACHED: {
    VOLUME_MIN_AGE_DAYS: 30,
    IP_IDLE_DAYS: 30,
    SNAPSHOT_AGE_DAYS: 90,
  },
} as const;

// ─── Guardrail Safety Constants (HARDCODED) ───────────────────
// These CANNOT be overridden via env vars. They are the safety backbone.

export const GUARDRAIL_CONSTANTS = {
  // CRITICAL: Only non-production environments are auto-modified
  ALLOWED_ENVIRONMENTS_FOR_AUTO_ACTION: [
    'DEVELOPMENT',
    'STAGING',
    'SANDBOX',
  ] as Environment[],

  // PRODUCTION is NEVER auto-modified without explicit human approval
  BLOCKED_ENVIRONMENTS: ['PRODUCTION'] as Environment[],

  // Maximum resource cost that can be auto-terminated without approval
  MAX_AUTO_TERMINATE_COST_USD: 500,

  // Maximum resource cost that can be auto-downsized without approval
  MAX_AUTO_DOWNSIZE_COST_USD: 1000,

  // Maximum percentage to downsize in a single action
  MAX_DOWNSIZE_PERCENT: 50,

  // Cooldown between actions on the same resource (minutes)
  COOLDOWN_MINUTES: 30,

  // Maximum actions per hour across all resources
  MAX_ACTIONS_PER_HOUR: 50,

  // Maximum actions per day
  MAX_ACTIONS_PER_DAY: 200,

  // Minimum confidence required for autonomous action
  MIN_CONFIDENCE_FOR_AUTO_ACTION: 0.85,

  // Services that are ALWAYS protected (never auto-terminate)
  PROTECTED_SERVICES: [
    'rds',
    'documentdb',
    'elasticache',
    'elasticsearch',
    'kinesis',
    'msk',
    'mq',
    'efs',
    'fsx',
    'transfer',
    'directconnect',
    'route53',
    'cloudfront',
    'waf',
    'shield',
    'guardduty',
    'securityhub',
    'inspector',
    'macie',
    'kms',
    'secretsmanager',
    'certificate-manager',
    'iam',
    'sts',
    'organizations',
    'controltower',
    'config',
    'cloudtrail',
  ],

  // Resource types that can be auto-terminated
  TERMINATABLE_TYPES: [
    'COMPUTE_INSTANCE',
    'COMPUTE_VM',
    'COMPUTE_CONTAINER',
    'KUBERNETES_POD',
    'SERVERLESS_FUNCTION',
    'NETWORK_NAT',
    'STORAGE_FILE',
  ],

  // Resource types that can be auto-downsized
  DOWNSIZABLE_TYPES: [
    'COMPUTE_INSTANCE',
    'COMPUTE_VM',
    'COMPUTE_CLUSTER',
    'DATABASE_RELATIONAL',
    'DATABASE_NOSQL',
    'DATABASE_CACHE',
  ],

  // Regions requiring additional scrutiny
  HIGH_PRIORITY_REGIONS: [
    'us-east-1',
    'eu-west-1',
    'eastus',
    'westeurope',
    'us-central1',
    'europe-west1',
  ],

  // Required tags to check before action
  REQUIRED_TAGS_FOR_ACTION: ['Environment', 'ManagedBy'],
  // Tags that BLOCK auto-action if present
  BLOCKING_TAGS: ['Critical', 'DoNotTerminate', 'ComplianceRequired', 'DataResidency'],
} as const;

// ─── API Constants ────────────────────────────────────────────

export const API_CONSTANTS = {
  VERSION: 'v1',
  PREFIX: '/api/v1',
  MAX_PAGE_SIZE: 100,
  DEFAULT_PAGE_SIZE: 20,
  CACHE_TTL: {
    DASHBOARD: 30,
    RESOURCES: 60,
    REPORTS: 300,
    SCAN_STATUS: 10,
  },
} as const;

// ─── Emission Equivalents ─────────────────────────────────────

export const EMISSION_EQUIVALENTS = {
  TREES_KG_PER_YEAR: 22.0,
  CAR_MILES_PER_KG: 2.3,
  SMARTPHONE_CHARGES_PER_KG: 121.0,
  HOURS_TV_PER_KG: 15.0,
  LITERS_WATER_PER_KG: 100.0,
} as const;

// ─── Classification Colors (for UI) ──────────────────────────

export const CLASSIFICATION_COLORS: Record<ResourceClassification, string> = {
  ZOMBIE: '#DC2626',
  IDLE: '#F59E0B',
  OVERSIZED: '#F97316',
  UNATTACHED: '#8B5CF6',
  DUPLICATE: '#EC4899',
  WASTE: '#EF4444',
  EFFICIENT: '#10B981',
  UNKNOWN: '#6B7280',
};

// ─── Provider Display Names ───────────────────────────────────

export const PROVIDER_NAMES: Record<CloudProvider, string> = {
  AWS: 'Amazon Web Services',
  AZURE: 'Microsoft Azure',
  GCP: 'Google Cloud Platform',
};

export const PROVIDER_ICONS: Record<CloudProvider, string> = {
  AWS: 'aws',
  AZURE: 'azure',
  GCP: 'gcp',
};

// ─── Environment Display ──────────────────────────────────────

export const ENVIRONMENT_LABELS: Record<Environment, string> = {
  PRODUCTION: 'Production',
  STAGING: 'Staging',
  DEVELOPMENT: 'Development',
  SANDBOX: 'Sandbox',
  UNKNOWN: 'Unknown',
};

export const ENVIRONMENT_COLORS: Record<Environment, string> = {
  PRODUCTION: '#DC2626',
  STAGING: '#F59E0B',
  DEVELOPMENT: '#3B82F6',
  SANDBOX: '#8B5CF6',
  UNKNOWN: '#6B7280',
};
