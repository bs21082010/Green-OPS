import { prisma } from '@greenops/database';
import { guardrailsEngine } from '@greenops/guardrails';
import { aiDecisionEngine } from './ai-decision-engine.js';
import { optimizationExecutor } from './executors/executor.js';
import { calculateCarbonSavedKg, carbonToTreesEquivalent } from '@greenops/shared';
import type {
  OptimizationDecision,
  Environment,
  CloudProvider,
} from '@greenops/shared';

/**
 * Self-Healing Optimizer — The autonomous optimization engine.
 *
 * Pipeline:
 * 1. Fetch waste-classified resources from Discovery
 * 2. Run AI Decision Engine for each waste resource
 * 3. Pass ALL decisions through Guardrails (non-negotiable)
 * 4. Execute approved actions
 * 5. Log everything immutably
 */
export class SelfHealingOptimizer {
  /**
   * Run the full autonomous optimization cycle.
   * Called by the scheduler every hour.
   */
  async runOptimizationCycle(): Promise<{
    decisionsMade: number;
    approved: number;
    blocked: number;
    executed: number;
    failed: number;
    totalSavingsUsd: number;
    totalCarbonSavedKg: number;
  }> {
    const startTime = Date.now();
    let decisionsMade = 0;
    let approved = 0;
    let blocked = 0;
    let executed = 0;
    let failed = 0;
    let totalSavingsUsd = 0;
    let totalCarbonSavedKg = 0;

    console.log('[Optimizer] Starting autonomous optimization cycle...');

    // 1. Fetch waste-classified resources
    const wasteResources = await prisma.cloudResource.findMany({
      where: {
        classification: { in: ['ZOMBIE', 'IDLE', 'OVERSIZED', 'UNATTACHED'] },
        status: { in: ['RUNNING', 'STOPPED'] },
      },
      include: { cloudAccount: true },
      orderBy: { wasteScore: 'desc' },
    });

    console.log(`[Optimizer] Found ${wasteResources.length} waste-classified resources`);

    // 2. Process each waste resource
    for (const resource of wasteResources) {
      try {
        // Skip excluded accounts
        if (resource.cloudAccount.isExcluded) continue;

        // 2a. AI Decision
        const decision = await aiDecisionEngine.decide({
          resource: {
            name: resource.name ?? resource.externalId,
            type: resource.resourceType,
            provider: resource.provider,
            environment: resource.environment,
            region: resource.region,
            cpuUtilization: resource.cpuUtilization ?? undefined,
            memoryUtilization: resource.memoryUtilization ?? undefined,
            monthlyCostUsd: resource.monthlyCostUsd ?? undefined,
            tags: (resource.tags as Record<string, string>) ?? {},
          },
          classification: resource.classification as 'ZOMBIE' | 'IDLE' | 'OVERSIZED' | 'UNATTACHED',
          wasteScore: resource.wasteScore,
          zombieScore: resource.zombieScore,
          idleScore: resource.idleScore,
          reasons: [],
        });

        decisionsMade++;

        // 2b. Guardrails Check (MANDATORY)
        const guardrailResult = await guardrailsEngine.evaluate({
          action: decision.action,
          resource: {
            externalId: resource.externalId,
            resourceType: resource.resourceType,
            service: resource.service,
            monthlyCostUsd: resource.monthlyCostUsd ?? undefined,
            tags: (resource.tags as Record<string, string>) ?? {},
          },
          environment: resource.environment as Environment,
          provider: resource.provider as CloudProvider,
        });

        if (!guardrailResult.passed) {
          blocked++;
          console.log(
            `[Optimizer] BLOCKED: ${resource.name} — ${guardrailResult.violations.map((v) => v.message).join(', ')}`,
          );

          // Record the blocked decision
          await prisma.optimizationAction.create({
            data: {
              cloudAccountId: resource.cloudAccountId,
              resourceId: resource.id,
              type: decision.action,
              strategy: decision.strategy,
              status: 'BLOCKED_BY_GUARDRAIL',
              aiDecision: decision as unknown as object,
              aiConfidence: decision.confidence,
              guardrailCheck: guardrailResult as unknown as object,
            },
          });
          continue;
        }

        approved++;

        // 2c. Create optimization action record
        const action = await prisma.optimizationAction.create({
          data: {
            cloudAccountId: resource.cloudAccountId,
            resourceId: resource.id,
            type: decision.action,
            strategy: decision.strategy,
            status: 'QUEUED',
            aiDecision: decision as unknown as object,
            aiConfidence: decision.confidence,
            guardrailCheck: guardrailResult as unknown as object,
            executorAction: {
              action: decision.action,
              externalId: resource.externalId,
              provider: resource.provider,
              region: resource.region,
            },
            costSavingUsd: decision.estimatedSavings.monthlyCostUsd,
            carbonSavedKg: decision.estimatedSavings.carbonSavedKg,
            estimatedMonthlySavingUsd: decision.estimatedSavings.monthlyCostUsd,
          },
        });

        // 2d. Execute (if not requiring approval or in dry run)
        if (!decision.requiresApproval || process.env.GUARDRAIL_DRY_RUN === 'true') {
          const result = await optimizationExecutor.execute({
            actionId: action.id,
            action: decision.action,
            resourceId: resource.id,
            externalId: resource.externalId,
            provider: resource.provider,
            region: resource.region,
          });

          if (result.success) {
            executed++;
            totalSavingsUsd += decision.estimatedSavings.monthlyCostUsd;
            totalCarbonSavedKg += decision.estimatedSavings.carbonSavedKg;
            guardrailsEngine.incrementActionCounters();
            guardrailsEngine.recordCooldown(resource.externalId);
            console.log(
              `[Optimizer] EXECUTED: ${decision.action} on ${resource.name} — saving $${decision.estimatedSavings.monthlyCostUsd.toFixed(2)}/mo`,
            );
          } else {
            failed++;
            console.error(`[Optimizer] FAILED: ${resource.name} — ${result.error}`);
          }
        } else {
          console.log(
            `[Optimizer] QUEUED for approval: ${decision.action} on ${resource.name} (confidence: ${decision.confidence})`,
          );
        }

        // 2e. Update resource carbon tracking
        if (decision.estimatedSavings.carbonSavedKg > 0) {
          await prisma.cloudResource.update({
            where: { id: resource.id },
            data: {
              efficiencyScore: Math.min(100, resource.efficiencyScore + 20),
            },
          });
        }
      } catch (err) {
        console.error(`[Optimizer] Error processing ${resource.externalId}:`, err);
        failed++;
      }
    }

    const duration = Date.now() - startTime;
    console.log(
      `[Optimizer] Cycle complete in ${duration}ms — ${decisionsMade} decisions, ${approved} approved, ${blocked} blocked, ${executed} executed, ${failed} failed`,
    );

    // Audit log
    await prisma.auditLog.create({
      data: {
        service: 'optimizer',
        action: 'OPTIMIZATION_CYCLE_COMPLETE',
        details: {
          duration,
          decisionsMade,
          approved,
          blocked,
          executed,
          failed,
          totalSavingsUsd,
          totalCarbonSavedKg,
          carbonTreesEquivalent: carbonToTreesEquivalent(totalCarbonSavedKg),
        },
      },
    });

    return {
      decisionsMade,
      approved,
      blocked,
      executed,
      failed,
      totalSavingsUsd,
      totalCarbonSavedKg,
    };
  }

  /**
   * Process a single resource optimization request
   */
  async optimizeResource(resourceId: string): Promise<OptimizationDecision | null> {
    const resource = await prisma.cloudResource.findUnique({ where: { id: resourceId } });
    if (!resource) return null;

    const decision = await aiDecisionEngine.decide({
      resource: {
        name: resource.name ?? resource.externalId,
        type: resource.resourceType,
        provider: resource.provider,
        environment: resource.environment,
        region: resource.region,
        cpuUtilization: resource.cpuUtilization ?? undefined,
        memoryUtilization: resource.memoryUtilization ?? undefined,
        monthlyCostUsd: resource.monthlyCostUsd ?? undefined,
        tags: (resource.tags as Record<string, string>) ?? {},
      },
      classification: resource.classification as 'ZOMBIE' | 'IDLE' | 'OVERSIZED' | 'UNATTACHED',
      wasteScore: resource.wasteScore,
      zombieScore: resource.zombieScore,
      idleScore: resource.idleScore,
      reasons: [],
    });

    return decision;
  }
}

export const selfHealingOptimizer = new SelfHealingOptimizer();
