import type {
  DiscoveredResource,
  ResourceMetrics,
  WasteClassification,
} from '@greenops/shared';
import { classifyResource, detectOversized, estimateMonthlyCost } from '@greenops/shared';
import { WASTE_THRESHOLDS } from '@greenops/shared';

export class WasteAnalyzer {
  /**
   * Full classification pipeline for a discovered resource.
   * Runs zombie detection, idle detection, oversized detection, and cost analysis.
   */
  analyze(
    resource: DiscoveredResource,
    metricsHistory: ResourceMetrics[],
  ): WasteClassification {
    const resourceAge = resource.firstSeenAt
      ? Math.floor((Date.now() - new Date(resource.firstSeenAt).getTime()) / (1000 * 60 * 60 * 24))
      : 0;

    const costEstimate = resource.monthlyCostUsd
      ?? estimateMonthlyCost({ vcpus: 2, provider: resource.provider });

    // 1) Core waste classification
    const classification = classifyResource(metricsHistory, costEstimate, resourceAge);

    // 2) Oversized detection
    const oversized = detectOversized(metricsHistory);
    const reasons = [...classification.reasons];
    if (oversized.isOversized) {
      reasons.push(`Oversized: can be downsized by ${oversized.reductionPercent}%`);
    }

    // 3) Unattached detection
    if (this.isUnattached(resource)) {
      reasons.push('Resource is unattached/orphaned');
      return {
        classification: 'UNATTACHED',
        confidence: 0.95,
        zombieScore: 0,
        idleScore: 0,
        wasteScore: 0.95,
        estimatedMonthlyWasteUsd: costEstimate,
      };
    }

    // 4) Compute final waste score
    const estimatedMonthlyWasteUsd = this.estimateMonthlyWaste(
      classification.classification,
      costEstimate,
      classification.wasteScore,
    );

    return {
      classification: classification.classification,
      confidence: classification.confidence,
      reasons,
      wasteScore: classification.wasteScore,
      zombieScore: classification.zombieScore,
      idleScore: classification.idleScore,
      estimatedMonthlyWasteUsd,
    };
  }

  /**
   * Batch analyze multiple resources efficiently
   */
  analyzeBatch(
    resources: DiscoveredResource[],
    metricsMap: Map<string, ResourceMetrics[]>,
  ): WasteClassification[] {
    return resources.map((resource) => {
      const metrics = metricsMap.get(resource.externalId) ?? [];
      return this.analyze(resource, metrics);
    });
  }

  /**
   * Detect if a resource is orphaned/unattached
   */
  private isUnattached(resource: DiscoveredResource): boolean {
    if (resource.service === 'ebs' && resource.status === 'STOPPED') {
      return true; // Unattached EBS volume
    }
    if (resource.service === 'network' && !resource.metadata?.associatedInstanceId) {
      return true; // Unassociated Elastic IP
    }
    if (resource.service === 'disk' && !resource.metadata?.attachedTo?.length) {
      return true; // Unattached Azure/GCP disk
    }
    return false;
  }

  /**
   * Estimate monthly waste in USD based on classification
   */
  private estimateMonthlyWaste(
    classification: string,
    monthlyCost: number,
    wasteScore: number,
  ): number {
    switch (classification) {
      case 'ZOMBIE':
        return monthlyCost; // 100% waste
      case 'IDLE':
        return monthlyCost * 0.8; // 80% waste (some base cost may be needed)
      case 'OVERSIZED':
        return monthlyCost * wasteScore * 0.5; // Partial waste
      case 'UNATTACHED':
        return monthlyCost; // 100% waste if paying for it
      default:
        return 0;
    }
  }
}
