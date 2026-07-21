import {
  GUARDRAIL_CONSTANTS,
  WASTE_THRESHOLDS,
} from '@greenops/shared';
import type {
  GuardrailCheck,
  GuardrailResult,
  GuardrailViolation,
  Environment,
  CloudProvider,
} from '@greenops/shared';

/**
 * GUARDRAILS ENGINE — The Safety Backbone
 *
 * This is the hardcoded safety layer that ALL optimization actions MUST pass through.
 * These rules are NON-OVERRIDABLE via environment variables or configuration.
 * The only way to modify them is through source code changes.
 *
 * Design principle: FAIL-CLOSED. If guardrails error out, the action is BLOCKED.
 */

export class GuardrailsEngine {
  private actionCounts = {
    hourly: 0,
    daily: 0,
    lastHourReset: Date.now(),
    lastDayReset: Date.now(),
  };

  private cooldowns: Map<string, number> = new Map(); // resourceId -> last action timestamp

  /**
   * Master guardrail check. ALL optimization decisions MUST pass through here.
   * Returns PASS/FAIL with detailed violation reasons.
   */
  async evaluate(check: GuardrailCheck): Promise<GuardrailResult> {
    const violations: GuardrailViolation[] = [];
    const warnings: string[] = [];

    try {
      // ── Rule 1: Environment Protection (CRITICAL)
      this.checkEnvironmentGuard(check, violations);

      // ── Rule 2: Protected Services
      this.checkProtectedService(check, violations);

      // ── Rule 3: Blocking Tags
      this.checkBlockingTags(check, violations);

      // ── Rule 4: Cost Thresholds
      this.checkCostThresholds(check, violations, warnings);

      // ── Rule 5: Cooldown Period
      this.checkCooldown(check, violations);

      // ── Rule 6: Rate Limits
      this.checkRateLimits(violations, warnings);

      // ── Rule 7: Action Type Validation
      this.checkActionTypeCompatibility(check, violations);

      // ── Rule 8: Dry Run Check
      if (process.env.GUARDRAIL_DRY_RUN === 'true') {
        warnings.push('DRY RUN mode enabled — action will be logged but NOT executed');
      }

      const passed = violations.filter((v) => v.severity === 'BLOCK').length === 0;

      // Audit log this guardrail evaluation
      await this.logGuardrailEvaluation(check, passed, violations, warnings);

      return { passed, violations, warnings };
    } catch (error) {
      // FAIL-CLOSED: If guardrails error, BLOCK the action
      return {
        passed: false,
        violations: [{
          rule: 'GUARDRAILS_ENGINE_ERROR',
          severity: 'BLOCK',
          message: `Guardrails engine error: ${error instanceof Error ? error.message : 'Unknown'}`,
          details: { originalError: String(error) },
        }],
        warnings: ['Guardrails engine encountered an error — action blocked as safety precaution'],
      };
    }
  }

  // ─── Rule 1: Environment Protection ─────────────────────────
  // CRITICAL: Only non-production environments can be auto-modified

  private checkEnvironmentGuard(
    check: GuardrailCheck,
    violations: GuardrailViolation[],
  ): void {
    if (GUARDRAIL_CONSTANTS.BLOCKED_ENVIRONMENTS.includes(check.environment)) {
      violations.push({
        rule: 'ENVIRONMENT_PROTECTION',
        severity: 'BLOCK',
        message: `PRODUCTION environment detected. Auto-action "${check.action}" on production resources is FORBIDDEN. Requires explicit human approval.`,
        details: {
          environment: check.environment,
          resourceType: check.resource.resourceType,
          blockedBy: 'GUARDRAIL_CONSTANTS.BLOCKED_ENVIRONMENTS',
        },
      });
    }

    if (!GUARDRAIL_CONSTANTS.ALLOWED_ENVIRONMENTS_FOR_AUTO_ACTION.includes(check.environment)) {
      if (check.environment === 'UNKNOWN') {
        violations.push({
          rule: 'ENVIRONMENT_UNKNOWN',
          severity: 'BLOCK',
          message: 'Cannot determine environment. Auto-action blocked until environment is classified.',
        });
      }
    }
  }

  // ─── Rule 2: Protected Services ─────────────────────────────
  // Databases, security, networking — never auto-kill

  private checkProtectedService(
    check: GuardrailCheck,
    violations: GuardrailViolation[],
  ): void {
    const service = check.resource.service?.toLowerCase();
    if (GUARDRAIL_CONSTANTS.PROTECTED_SERVICES.includes(service)) {
      violations.push({
        rule: 'PROTECTED_SERVICE',
        severity: 'BLOCK',
        message: `Service "${service}" is in the protected services list. Auto-${check.action} is forbidden.`,
        details: {
          service,
          protectedList: GUARDRAIL_CONSTANTS.PROTECTED_SERVICES,
        },
      });
    }
  }

  // ─── Rule 3: Blocking Tags ──────────────────────────────────

  private checkBlockingTags(
    check: GuardrailCheck,
    violations: GuardrailViolation[],
  ): void {
    const tags = check.resource.tags ?? {};
    for (const tag of GUARDRAIL_CONSTANTS.BLOCKING_TAGS) {
      if (tag in tags) {
        violations.push({
          rule: 'BLOCKING_TAG',
          severity: 'BLOCK',
          message: `Blocking tag "${tag}" found on resource. Auto-action forbidden.`,
          details: { tag, tagValue: tags[tag] },
        });
      }
    }
  }

  // ─── Rule 4: Cost Thresholds ────────────────────────────────

  private checkCostThresholds(
    check: GuardrailCheck,
    violations: GuardrailViolation[],
    warnings: string[],
  ): void {
    const cost = check.resource.monthlyCostUsd ?? 0;

    if (check.action === 'TERMINATE' || check.action === 'DELETE') {
      if (cost > GUARDRAIL_CONSTANTS.MAX_AUTO_TERMINATE_COST_USD) {
        violations.push({
          rule: 'COST_THRESHOLD_TERMINATE',
          severity: 'BLOCK',
          message: `Resource monthly cost ($${cost.toFixed(2)}) exceeds auto-terminate threshold ($${GUARDRAIL_CONSTANTS.MAX_AUTO_TERMINATE_COST_USD}). Requires human approval.`,
          details: { cost, threshold: GUARDRAIL_CONSTANTS.MAX_AUTO_TERMINATE_COST_USD },
        });
      }
    }

    if (check.action === 'DOWNSIZE' || check.action === 'RIGHTSIZE') {
      if (cost > GUARDRAIL_CONSTANTS.MAX_AUTO_DOWNSIZE_COST_USD) {
        warnings.push(`Resource monthly cost ($${cost.toFixed(2)}) exceeds auto-downsize threshold. Executing with caution.`);
      }
    }
  }

  // ─── Rule 5: Cooldown Period ────────────────────────────────

  private checkCooldown(
    check: GuardrailCheck,
    violations: GuardrailViolation[],
  ): void {
    const lastAction = this.cooldowns.get(check.resource.externalId);
    if (lastAction) {
      const minutesSince = (Date.now() - lastAction) / (1000 * 60);
      if (minutesSince < GUARDRAIL_CONSTANTS.COOLDOWN_MINUTES) {
        violations.push({
          rule: 'COOLDOWN_PERIOD',
          severity: 'BLOCK',
          message: `Resource is in cooldown period. Last action was ${minutesSince.toFixed(1)} min ago. Cooldown is ${GUARDRAIL_CONSTANTS.COOLDOWN_MINUTES} min.`,
          details: {
            lastAction: new Date(lastAction).toISOString(),
            cooldownMinutes: GUARDRAIL_CONSTANTS.COOLDOWN_MINUTES,
            minutesRemaining: GUARDRAIL_CONSTANTS.COOLDOWN_MINUTES - minutesSince,
          },
        });
      }
    }
  }

  // ─── Rule 6: Rate Limits ────────────────────────────────────

  private checkRateLimits(
    violations: GuardrailViolation[],
    warnings: string[],
  ): void {
    this.resetCountersIfNeeded();

    if (this.actionCounts.hourly >= GUARDRAIL_CONSTANTS.MAX_ACTIONS_PER_HOUR) {
      violations.push({
        rule: 'HOURLY_RATE_LIMIT',
        severity: 'BLOCK',
        message: `Hourly action limit reached (${GUARDRAIL_CONSTANTS.MAX_ACTIONS_PER_HOUR}/${GUARDRAIL_CONSTANTS.MAX_ACTIONS_PER_HOUR}). Queue remaining actions.`,
      });
    }

    if (this.actionCounts.daily >= GUARDRAIL_CONSTANTS.MAX_ACTIONS_PER_DAY) {
      violations.push({
        rule: 'DAILY_RATE_LIMIT',
        severity: 'BLOCK',
        message: `Daily action limit reached (${GUARDRAIL_CONSTANTS.MAX_ACTIONS_PER_DAY}/${GUARDRAIL_CONSTANTS.MAX_ACTIONS_PER_DAY}).`,
      });
    }

    if (this.actionCounts.hourly >= GUARDRAIL_CONSTANTS.MAX_ACTIONS_PER_HOUR * 0.8) {
      warnings.push(`Approaching hourly rate limit: ${this.actionCounts.hourly}/${GUARDRAIL_CONSTANTS.MAX_ACTIONS_PER_HOUR}`);
    }
  }

  // ─── Rule 7: Action Type Compatibility ──────────────────────

  private checkActionTypeCompatibility(
    check: GuardrailCheck,
    violations: GuardrailViolation[],
  ): void {
    const resourceType = check.resource.resourceType;

    if (check.action === 'TERMINATE' || check.action === 'DELETE') {
      if (!GUARDRAIL_CONSTANTS.TERMINATABLE_TYPES.includes(resourceType as never)) {
        violations.push({
          rule: 'ACTION_TYPE_MISMATCH',
          severity: 'BLOCK',
          message: `Resource type "${resourceType}" cannot be terminated/deleted.`,
        });
      }
    }

    if (check.action === 'DOWNSIZE' || check.action === 'RIGHTSIZE') {
      if (!GUARDRAIL_CONSTANTS.DOWNSIZABLE_TYPES.includes(resourceType as never)) {
        violations.push({
          rule: 'ACTION_TYPE_MISMATCH',
          severity: 'BLOCK',
          message: `Resource type "${resourceType}" cannot be downsized.`,
        });
      }
    }
  }

  // ─── Rate Limit Counters ────────────────────────────────────

  incrementActionCounters(): void {
    this.resetCountersIfNeeded();
    this.actionCounts.hourly++;
    this.actionCounts.daily++;
  }

  recordCooldown(resourceId: string): void {
    this.cooldowns.set(resourceId, Date.now());
  }

  private resetCountersIfNeeded(): void {
    const now = Date.now();
    if (now - this.actionCounts.lastHourReset > 3600 * 1000) {
      this.actionCounts.hourly = 0;
      this.actionCounts.lastHourReset = now;
    }
    if (now - this.actionCounts.lastDayReset > 86400 * 1000) {
      this.actionCounts.daily = 0;
      this.actionCounts.lastDayReset = now;
    }
  }

  // ─── Audit Trail ────────────────────────────────────────────

  private async logGuardrailEvaluation(
    check: GuardrailCheck,
    passed: boolean,
    violations: GuardrailViolation[],
    warnings: string[],
  ): Promise<void> {
    try {
      const { prisma } = await import('@greenops/database');
      await prisma.auditLog.create({
        data: {
          service: 'guardrails',
          action: passed ? 'EVALUATION_PASSED' : 'EVALUATION_BLOCKED',
          resourceType: check.resource.resourceType,
          resourceId: check.resource.externalId,
          details: {
            action: check.action,
            environment: check.environment,
            provider: check.provider,
            violations: violations.map((v) => ({
              rule: v.rule,
              severity: v.severity,
              message: v.message,
            })),
            warnings,
            passed,
          },
        },
      });
    } catch (err) {
      // Don't let audit log failure block the action
      console.error('[Guardrails] Failed to log evaluation:', err);
    }
  }

  /**
   * Get current rate limit status (for dashboard)
   */
  getRateLimitStatus(): { hourly: { used: number; max: number }; daily: { used: number; max: number } } {
    this.resetCountersIfNeeded();
    return {
      hourly: {
        used: this.actionCounts.hourly,
        max: GUARDRAIL_CONSTANTS.MAX_ACTIONS_PER_HOUR,
      },
      daily: {
        used: this.actionCounts.daily,
        max: GUARDRAIL_CONSTANTS.MAX_ACTIONS_PER_DAY,
      },
    };
  }
}

export const guardrailsEngine = new GuardrailsEngine();
