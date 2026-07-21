import { prisma } from '@greenops/database';
import {
  createDiscoveryProvider,
  type DiscoveredResource,
} from '../providers/index.js';
import { WasteAnalyzer } from '../analyzers/waste-analyzer.js';
import type { Environment, CloudProvider } from '@greenops/shared';

export interface ScanOptions {
  cloudAccountId: string;
  provider: string;
  accountId: string;
  region: string;
  triggerType?: 'SCHEDULED' | 'MANUAL' | 'WEBHOOK' | 'EVENT_DRIVEN';
}

export interface ScanResult {
  scanSessionId: string;
  resourcesFound: number;
  zombiesFound: number;
  idleFound: number;
  wasteFound: number;
  estimatedSavings: number;
  duration: number;
}

export class DiscoveryService {
  private analyzer = new WasteAnalyzer();

  /**
   * Execute a full scan for a cloud account/region combination.
   * This is the core autonomous discovery pipeline.
   */
  async executeScan(options: ScanOptions): Promise<ScanResult> {
    const startTime = Date.now();

    // Create scan session record
    const scanSession = await prisma.scanSession.create({
      data: {
        cloudAccountId: options.cloudAccountId,
        provider: options.provider as CloudProvider,
        region: options.region,
        status: 'RUNNING',
        triggerType: options.triggerType ?? 'SCHEDULED',
      },
    });

    try {
      const provider = createDiscoveryProvider(options.provider);

      // 1. Discover all resources
      const resources = await provider.discoverResources(options.accountId, options.region);
      let zombiesFound = 0;
      let idleFound = 0;
      let wasteFound = 0;
      let estimatedSavings = 0;

      // 2. Process each resource
      for (const resource of resources) {
        try {
          // Get or create resource record
          const dbResource = await this.upsertResource(resource, options);

          // Fetch metrics history (last 14 days)
          const metrics = await provider.getResourceMetrics(
            resource.externalId,
            resource.region,
            336, // 14 days in hours
          );

          // Run waste analysis
          const classification = this.analyzer.analyze(resource, metrics);

          // Update resource with classification
          await prisma.cloudResource.update({
            where: { id: dbResource.id },
            data: {
              classification: classification.classification,
              zombieScore: classification.zombieScore,
              idleScore: classification.idleScore,
              wasteScore: classification.wasteScore,
              cpuUtilization: metrics.length > 0 ? metrics[0].cpuUtilization : null,
              memoryUtilization: metrics.length > 0 ? metrics[0].memoryUtilization : null,
              lastActivityAt: metrics.length > 0 ? metrics[0].timestamp : null,
              lastScannedAt: new Date(),
            },
          });

          // Record scan result
          await prisma.scanResult.create({
            data: {
              scanSessionId: scanSession.id,
              resourceId: dbResource.id,
              changeType: 'UPDATED',
              currentState: resource as unknown as object,
              wasteIndicators: classification as unknown as object,
            },
          });

          // Count waste categories
          if (classification.classification === 'ZOMBIE') zombiesFound++;
          if (classification.classification === 'IDLE') idleFound++;
          if (['ZOMBIE', 'IDLE', 'OVERSIZED', 'UNATTACHED'].includes(classification.classification)) {
            wasteFound++;
            estimatedSavings += classification.estimatedMonthlyWasteUsd;
          }
        } catch (err) {
          console.error(`[Discovery] Failed to process resource ${resource.externalId}:`, err);
        }
      }

      // 3. Update scan session
      const duration = Date.now() - startTime;
      await prisma.scanSession.update({
        where: { id: scanSession.id },
        data: {
          status: 'COMPLETED',
          resourcesFound: resources.length,
          zombiesFound,
          idleFound,
          wasteFound,
          estimatedSavings,
          completedAt: new Date(),
          durationMs: duration,
        },
      });

      // 4. Update last scan time on account
      await prisma.cloudAccount.update({
        where: { id: options.cloudAccountId },
        data: { lastScanAt: new Date() },
      });

      // 5. Create audit log
      await prisma.auditLog.create({
        data: {
          service: 'discovery',
          action: 'SCAN_COMPLETED',
          resourceType: 'CloudAccount',
          resourceId: options.cloudAccountId,
          details: {
            region: options.region,
            resourcesFound: resources.length,
            zombiesFound,
            idleFound,
            wasteFound,
            estimatedSavings,
            duration,
          },
        },
      });

      return {
        scanSessionId: scanSession.id,
        resourcesFound: resources.length,
        zombiesFound,
        idleFound,
        wasteFound,
        estimatedSavings,
        duration,
      };
    } catch (error) {
      const duration = Date.now() - startTime;
      await prisma.scanSession.update({
        where: { id: scanSession.id },
        data: {
          status: 'FAILED',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
          completedAt: new Date(),
          durationMs: duration,
        },
      });
      throw error;
    }
  }

  /**
   * Scan ALL active cloud accounts across all providers.
   * This is the main entry point for scheduled scans.
   */
  async scanAllAccounts(triggerType: 'SCHEDULED' | 'MANUAL' = 'SCHEDULED'): Promise<ScanResult[]> {
    const accounts = await prisma.cloudAccount.findMany({
      where: { isActive: true, isExcluded: false },
    });

    const results: ScanResult[] = [];

    for (const account of accounts) {
      const regions = this.getRegionsForAccount(account);
      for (const region of regions) {
        try {
          const result = await this.executeScan({
            cloudAccountId: account.id,
            provider: account.provider,
            accountId: account.accountId,
            region,
            triggerType,
          });
          results.push(result);
        } catch (err) {
          console.error(`[Discovery] Failed scan for ${account.provider}/${account.accountId}/${region}:`, err);
        }
      }
    }

    return results;
  }

  private getRegionsForAccount(account: { provider: string; region?: string | null }): string[] {
    if (account.region) return [account.region];

    const envKey = `AWS_SCANNABLE_REGIONS`;
    if (account.provider === 'AWS' && process.env[envKey]) {
      return process.env[envKey]!.split(',');
    }

    // Default regions per provider
    const defaults: Record<string, string[]> = {
      AWS: ['us-east-1', 'us-west-2', 'eu-west-1'],
      AZURE: ['eastus', 'westeurope'],
      GCP: ['us-central1', 'europe-west1'],
    };

    return defaults[account.provider] ?? ['us-east-1'];
  }

  private async upsertResource(
    resource: DiscoveredResource,
    options: ScanOptions,
  ) {
    return prisma.cloudResource.upsert({
      where: {
        provider_externalId_region: {
          provider: resource.provider,
          externalId: resource.externalId,
          region: resource.region,
        },
      },
      create: {
        externalId: resource.externalId,
        name: resource.name,
        provider: resource.provider,
        resourceType: resource.resourceType,
        service: resource.service,
        region: resource.region,
        accountId: resource.accountId,
        cloudAccountId: options.cloudAccountId,
        environment: resource.environment,
        status: resource.status,
        cpuUtilization: resource.cpuUtilization,
        memoryUtilization: resource.memoryUtilization,
        storageBytes: resource.storageBytes ? BigInt(resource.storageBytes.toString()) : null,
        lastActivityAt: resource.lastActivityAt,
        monthlyCostUsd: resource.monthlyCostUsd,
        tags: resource.tags,
        metadata: resource.metadata,
      },
      update: {
        name: resource.name,
        status: resource.status,
        cpuUtilization: resource.cpuUtilization,
        memoryUtilization: resource.memoryUtilization,
        storageBytes: resource.storageBytes ? BigInt(resource.storageBytes.toString()) : undefined,
        lastActivityAt: resource.lastActivityAt,
        monthlyCostUsd: resource.monthlyCostUsd,
        tags: resource.tags,
        metadata: resource.metadata,
        lastScannedAt: new Date(),
      },
    });
  }
}

export const discoveryService = new DiscoveryService();
