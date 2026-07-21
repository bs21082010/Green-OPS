import type { ResourceMetrics, ResourceClassification } from '../types/index.js';
import {
  CARBON_FACTORS,
  COST_ESTIMATES,
  WASTE_THRESHOLDS,
  EMISSION_EQUIVALENTS,
} from '../constants/index.js';

// ─── Carbon Calculations ──────────────────────────────────────

export function calculateCarbonSavedKg(params: {
  vcpuHoursSaved: number;
  region: string;
  provider: string;
  storageGbFreed?: number;
  networkGbTransferred?: number;
}): number {
  const regionKey = params.region.toLowerCase();
  const intensity = CARBON_FACTORS.CARBON_INTENSITY_BY_REGION[regionKey as keyof typeof CARBON_FACTORS.CARBON_INTENSITY_BY_REGION]
    ?? CARBON_FACTORS.CARBON_INTENSITY_BY_REGION.DEFAULT;
  const pue = CARBON_FACTORS.PUE[params.provider as keyof typeof CARBON_FACTORS.PUE]
    ?? CARBON_FACTORS.PUE.DEFAULT;

  const vcpuPowerKwh = params.vcpuHoursSaved * CARBON_FACTORS.VCPU_POWER_CONSUMPTION.DEFAULT;
  const totalPowerKwh = vcpuPowerKwh * pue;
  const computeCarbon = totalPowerKwh * intensity;

  let storageCarbon = 0;
  if (params.storageGbFreed) {
    storageCarbon = params.storageGbFreed * CARBON_FACTORS.STORAGE_CARBON_PER_GB_MONTH * 30;
  }

  let networkCarbon = 0;
  if (params.networkGbTransferred) {
    networkCarbon = params.networkGbTransferred * CARBON_FACTORS.NETWORK_CARBON_PER_GB;
  }

  return Math.round((computeCarbon + storageCarbon + networkCarbon) * 10000) / 10000;
}

export function carbonToTreesEquivalent(carbonKg: number): number {
  return Math.round(carbonKg / EMISSION_EQUIVALENTS.TREES_KG_PER_YEAR);
}

export function carbonToCarMiles(carbonKg: number): number {
  return Math.round(carbonKg * EMISSION_EQUIVALENTS.CAR_MILES_PER_KG * 10) / 10;
}

// ─── Cost Calculations ────────────────────────────────────────

export function estimateMonthlyCost(params: {
  vcpus: number;
  provider: string;
  hoursPerMonth?: number;
}): number {
  const costPerHour = COST_ESTIMATES.VCPU_COST_PER_HOUR[params.provider as keyof typeof COST_ESTIMATES.VCPU_COST_PER_HOUR]
    ?? COST_ESTIMATES.VCPU_COST_PER_HOUR.DEFAULT;
  const hours = params.hoursPerMonth ?? 730; // Average month
  return params.vcpus * costPerHour * hours;
}

export function estimateStorageCost(params: {
  sizeGb: number;
  provider: string;
}): number {
  const costPerGb = COST_ESTIMATES.STORAGE_COST_PER_GB_MONTH[params.provider as keyof typeof COST_ESTIMATES.STORAGE_COST_PER_GB_MONTH]
    ?? COST_ESTIMATES.STORAGE_COST_PER_GB_MONTH.DEFAULT;
  return params.sizeGb * costPerGb;
}

// ─── Waste Detection Engine ───────────────────────────────────

export function classifyResource(
  metrics: ResourceMetrics[],
  monthlyCostUsd: number,
  resourceAge: number, // days
): {
  classification: ResourceClassification;
  confidence: number;
  zombieScore: number;
  idleScore: number;
  wasteScore: number;
  reasons: string[];
} {
  const reasons: string[] = [];
  let zombieScore = 0;
  let idleScore = 0;

  if (metrics.length === 0) {
    return {
      classification: 'UNKNOWN',
      confidence: 0.1,
      zombieScore: 0,
      idleScore: 0,
      wasteScore: 0,
      reasons: ['No metrics data available'],
    };
  }

  const avgCpu = average(metrics.map((m) => m.cpuUtilization));
  const avgMemory = average(metrics.map((m) => m.memoryUtilization));
  const totalNetworkIn = metrics.reduce((sum, m) => sum + m.networkInBytes, 0);
  const totalNetworkOut = metrics.reduce((sum, m) => sum + m.networkOutBytes, 0);
  const totalNetwork = totalNetworkIn + totalNetworkOut;

  // ── Zombie Detection
  if (avgCpu <= WASTE_THRESHOLDS.ZOMBIE.CPU_MAX_PERCENT) {
    zombieScore += 0.4;
    reasons.push(`CPU utilization critically low: ${avgCpu.toFixed(2)}%`);
  }
  if (avgMemory <= WASTE_THRESHOLDS.ZOMBIE.MEMORY_MAX_PERCENT) {
    zombieScore += 0.2;
    reasons.push(`Memory utilization critically low: ${avgMemory.toFixed(2)}%`);
  }
  if (totalNetwork <= WASTE_THRESHOLDS.ZOMBIE.NETWORK_MAX_BYTES * metrics.length) {
    zombieScore += 0.2;
    reasons.push('Negligible network activity detected');
  }
  if (resourceAge >= WASTE_THRESHOLDS.ZOMBIE.MIN_IDLE_DAYS) {
    zombieScore += 0.2;
    reasons.push(`Resource has been idle for ${resourceAge} days`);
  }

  // ── Idle Detection (less aggressive than zombie)
  if (avgCpu <= WASTE_THRESHOLDS.IDLE.CPU_MAX_PERCENT && zombieScore < 0.6) {
    idleScore += 0.35;
    reasons.push(`Low CPU utilization: ${avgCpu.toFixed(2)}%`);
  }
  if (avgMemory <= WASTE_THRESHOLDS.IDLE.MEMORY_MAX_PERCENT && zombieScore < 0.6) {
    idleScore += 0.25;
    reasons.push(`Low memory utilization: ${avgMemory.toFixed(2)}%`);
  }
  if (totalNetwork <= WASTE_THRESHOLDS.IDLE.NETWORK_MAX_BYTES * metrics.length) {
    idleScore += 0.2;
    reasons.push('Minimal network traffic');
  }
  if (resourceAge >= WASTE_THRESHOLDS.IDLE.MIN_IDLE_DAYS) {
    idleScore += 0.2;
  }

  zombieScore = Math.min(zombieScore, 1);
  idleScore = Math.min(idleScore, 1);
  const wasteScore = Math.max(zombieScore, idleScore);

  let classification: ResourceClassification;
  let confidence: number;

  if (zombieScore >= 0.7) {
    classification = 'ZOMBIE';
    confidence = zombieScore;
  } else if (idleScore >= 0.6) {
    classification = 'IDLE';
    confidence = idleScore;
  } else if (wasteScore >= 0.3) {
    classification = 'WASTE';
    confidence = wasteScore;
  } else {
    classification = 'EFFICIENT';
    confidence = 1 - wasteScore;
  }

  return { classification, confidence, zombieScore, idleScore, wasteScore, reasons };
}

// ─── Oversize Detection ───────────────────────────────────────

export function detectOversized(metrics: ResourceMetrics[]): {
  isOversized: boolean;
  recommendedVcpus: number;
  reductionPercent: number;
} {
  if (metrics.length === 0) {
    return { isOversized: false, recommendedVcpus: 0, reductionPercent: 0 };
  }

  const avgCpu = average(metrics.map((m) => m.cpuUtilization));
  const avgMemory = average(metrics.map((m) => m.memoryUtilization));

  const isOversized =
    avgCpu <= WASTE_THRESHOLDS.OVERSIZED.CPU_MAX_UTILIZATION &&
    avgMemory <= WASTE_THRESHOLDS.OVERSIZED.MEMORY_MAX_UTILIZATION;

  let reductionPercent = 0;
  if (isOversized) {
    const cpuReduction = Math.min(
      100 - (avgCpu / WASTE_THRESHOLDS.OVERSIZED.CPU_MAX_UTILIZATION) * 100,
      WASTE_THRESHOLDS.OVERSIZED.SIZE_REDUCTION_TARGET * 100,
    );
    const memReduction = Math.min(
      100 - (avgMemory / WASTE_THRESHOLDS.OVERSIZED.MEMORY_MAX_UTILIZATION) * 100,
      WASTE_THRESHOLDS.OVERSIZED.SIZE_REDUCTION_TARGET * 100,
    );
    reductionPercent = Math.max(cpuReduction, memReduction);
  }

  return {
    isOversized,
    recommendedVcpus: isOversized ? Math.max(1, Math.ceil((100 - reductionPercent) / 100 * 8)) : 0,
    reductionPercent: Math.round(reductionPercent),
  };
}

// ─── Utility ──────────────────────────────────────────────────

function average(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export function generateReportSummary(params: {
  resourcesScanned: number;
  wasteFound: number;
  costSavedUsd: number;
  carbonSavedKg: number;
  actionsSucceeded: number;
  actionsBlocked: number;
}): string {
  const treeEquiv = carbonToTreesEquivalent(params.carbonSavedKg);
  const carMiles = carbonToCarMiles(params.carbonSavedKg);

  return [
    `Zero-Touch Green-Ops Daily Report`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `Scanned ${params.resourcesScanned} cloud resources and identified ${params.wasteFound} waste items.`,
    `Autonomously executed ${params.actionsSucceeded} optimization actions.`,
    params.actionsBlocked > 0 ? `${params.actionsBlocked} actions were blocked by guardrails.` : '',
    ``,
    `Impact:`,
    `  💰 $${params.costSavedUsd.toFixed(2)} saved (${(params.costSavedUsd * 12).toFixed(2)} annualized)`,
    `  🌱 ${params.carbonSavedKg.toFixed(4)} kg CO₂e avoided`,
    `  🌳 Equivalent to ${treeEquiv} trees absorbing CO₂ for a year`,
    `  🚗 Equivalent to ${carMiles} miles not driven`,
  ].filter(Boolean).join('\n');
}
