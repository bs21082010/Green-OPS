import type {
  OptimizationType,
  OptimizationExecution,
  CloudDiscoveryProvider,
} from '@greenops/shared';
import { createDiscoveryProvider } from '@greenops/discovery';
import { prisma } from '@greenops/database';

/**
 * Optimization Executor — Runs the actual cloud API calls.
 * All executions are logged immutably for audit trail.
 */
export class OptimizationExecutor {
  private providers: Map<string, CloudDiscoveryProvider> = new Map();

  async execute(params: {
    actionId: string;
    action: OptimizationType;
    resourceId: string;
    externalId: string;
    provider: string;
    region: string;
  }): Promise<OptimizationExecution> {
    const startTime = Date.now();

    try {
      // Update status to EXECUTING
      await prisma.optimizationAction.update({
        where: { id: params.actionId },
        data: { status: 'EXECUTING' },
      });

      const provider = this.getProvider(params.provider);

      // DRY RUN check
      if (process.env.GUARDRAIL_DRY_RUN === 'true') {
        const result: OptimizationExecution = {
          actionId: params.actionId,
          success: true,
          result: { dryRun: true, action: params.action, externalId: params.externalId },
          rollbackAvailable: false,
          executedAt: new Date(),
        };

        await this.recordExecution(params.actionId, result);
        return result;
      }

      // Execute the action
      await this.executeAction(provider, params.action, params.externalId, params.region);

      const result: OptimizationExecution = {
        actionId: params.actionId,
        success: true,
        result: { action: params.action, externalId: params.externalId },
        rollbackAvailable: ['STOP', 'DOWNSIZE'].includes(params.action),
        executedAt: new Date(),
      };

      await this.recordExecution(params.actionId, result);
      return result;
    } catch (error) {
      const result: OptimizationExecution = {
        actionId: params.actionId,
        success: false,
        error: error instanceof Error ? error.message : 'Unknown execution error',
        rollbackAvailable: false,
        executedAt: new Date(),
      };

      await this.recordExecution(params.actionId, result);
      return result;
    }
  }

  private async executeAction(
    provider: CloudDiscoveryProvider,
    action: OptimizationType,
    externalId: string,
    region: string,
  ): Promise<void> {
    switch (action) {
      case 'STOP':
        await provider.stopInstance(externalId, region);
        break;
      case 'TERMINATE':
      case 'DELETE':
        await provider.terminateInstance(externalId, region);
        break;
      case 'DOWNSIZE':
      case 'RIGHTSIZE':
        await provider.resizeInstance(externalId, region, 'next-smaller');
        break;
      case 'PAUSE_SCHEDULE':
        await provider.pauseSchedule(externalId, region);
        break;
      case 'ARCHIVE':
      case 'CONSOLIDATE':
      case 'MIGRATE':
        throw new Error(`Action "${action}" requires manual implementation`);
      default:
        throw new Error(`Unknown action: ${action}`);
    }
  }

  private async recordExecution(
    actionId: string,
    result: OptimizationExecution,
  ): Promise<void> {
    const statusMap: Record<string, string> = {
      true: 'COMPLETED',
      false: 'FAILED',
    };

    await prisma.optimizationAction.update({
      where: { id: actionId },
      data: {
        status: statusMap[String(result.success)] as 'COMPLETED' | 'FAILED',
        executedAt: result.executedAt,
        executionResult: result.result as object,
        executionError: result.error,
      },
    });

    await prisma.auditLog.create({
      data: {
        service: 'optimizer',
        action: result.success ? 'EXECUTION_SUCCESS' : 'EXECUTION_FAILED',
        resourceType: 'OptimizationAction',
        resourceId: actionId,
        details: result as unknown as object,
      },
    });
  }

  private getProvider(name: string): CloudDiscoveryProvider {
    if (!this.providers.has(name)) {
      this.providers.set(name, createDiscoveryProvider(name));
    }
    return this.providers.get(name)!;
  }
}

export const optimizationExecutor = new OptimizationExecutor();
