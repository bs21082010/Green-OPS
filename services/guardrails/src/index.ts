import Fastify from 'fastify';
import { guardrailsEngine } from './engine.js';
import { GUARDRAIL_CONSTANTS } from '@greenops/shared';

const app = Fastify({ logger: true });

app.get('/health', async () => ({ status: 'ok', service: 'guardrails' }));

// ── Guardrails status endpoint (read-only) ────────────────────
app.get('/api/v1/guardrails/status', async () => {
  return {
    success: true,
    data: {
      rateLimits: guardrailsEngine.getRateLimitStatus(),
      constants: {
        protectedEnvironments: GUARDRAIL_CONSTANTS.BLOCKED_ENVIRONMENTS,
        allowedEnvironments: GUARDRAIL_CONSTANTS.ALLOWED_ENVIRONMENTS_FOR_AUTO_ACTION,
        protectedServices: GUARDRAIL_CONSTANTS.PROTECTED_SERVICES,
        maxAutoTerminateCost: GUARDRAIL_CONSTANTS.MAX_AUTO_TERMINATE_COST_USD,
        maxAutoDownsizeCost: GUARDRAIL_CONSTANTS.MAX_AUTO_DOWNSIZE_COST_USD,
        cooldownMinutes: GUARDRAIL_CONSTANTS.COOLDOWN_MINUTES,
        maxActionsPerHour: GUARDRAIL_CONSTANTS.MAX_ACTIONS_PER_HOUR,
        maxActionsPerDay: GUARDRAIL_CONSTANTS.MAX_ACTIONS_PER_DAY,
        blockingTags: GUARDRAIL_CONSTANTS.BLOCKING_TAGS,
      },
    },
  };
});

// ── Manual guardrail check endpoint ───────────────────────────
app.post('/api/v1/guardrails/check', async (request, reply) => {
  const body = request.body as {
    action: string;
    resource: {
      externalId: string;
      resourceType: string;
      service: string;
      monthlyCostUsd?: number;
      tags?: Record<string, string>;
    };
    environment: string;
    provider: string;
  };

  if (!body.action || !body.resource?.externalId) {
    return reply.status(400).send({ error: 'action and resource are required' });
  }

  const result = await guardrailsEngine.evaluate({
    action: body.action as never,
    resource: {
      externalId: body.resource.externalId,
      resourceType: body.resource.resourceType as never,
      service: body.resource.service,
      monthlyCostUsd: body.resource.monthlyCostUsd,
      tags: body.resource.tags,
    } as never,
    environment: body.environment as never,
    provider: body.provider as never,
  });

  return { success: true, data: result };
});

// ── Get guardrail rules (for transparency) ────────────────────
app.get('/api/v1/guardrails/rules', async () => {
  return {
    success: true,
    data: {
      rules: [
        {
          id: 'ENVIRONMENT_PROTECTION',
          name: 'Environment Protection',
          description: 'Only non-production environments can be auto-modified',
          severity: 'BLOCK',
          hardcoded: true,
        },
        {
          id: 'PROTECTED_SERVICE',
          name: 'Protected Services',
          description: 'Databases, security, networking services are never auto-terminated',
          severity: 'BLOCK',
          hardcoded: true,
        },
        {
          id: 'BLOCKING_TAG',
          name: 'Blocking Tags',
          description: 'Resources with Critical/DoNotTerminate/Compliance tags are protected',
          severity: 'BLOCK',
          hardcoded: true,
        },
        {
          id: 'COST_THRESHOLD_TERMINATE',
          name: 'Cost Threshold (Terminate)',
          description: `Resources costing more than $${GUARDRAIL_CONSTANTS.MAX_AUTO_TERMINATE_COST_USD}/mo require human approval`,
          severity: 'BLOCK',
          hardcoded: true,
        },
        {
          id: 'COOLDOWN_PERIOD',
          name: 'Cooldown Period',
          description: `${GUARDRAIL_CONSTANTS.COOLDOWN_MINUTES} minute cooldown between actions on same resource`,
          severity: 'BLOCK',
          hardcoded: true,
        },
        {
          id: 'RATE_LIMIT',
          name: 'Rate Limiting',
          description: `${GUARDRAIL_CONSTANTS.MAX_ACTIONS_PER_HOUR}/hour, ${GUARDRAIL_CONSTANTS.MAX_ACTIONS_PER_DAY}/day max`,
          severity: 'BLOCK',
          hardcoded: true,
        },
        {
          id: 'ACTION_TYPE_MISMATCH',
          name: 'Action Type Validation',
          description: 'Validates that resource type supports the requested action',
          severity: 'BLOCK',
          hardcoded: true,
        },
      ],
    },
  };
});

const start = async () => {
  const port = parseInt(process.env.PORT ?? '3003');
  await app.listen({ port, host: '0.0.0.0' });
  console.log(`[Guardrails Service] listening on port ${port}`);
};

start().catch(console.error);
