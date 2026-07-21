import Fastify from 'fastify';
import { scheduler } from './scheduler.js';
import { discoveryService } from '@greenops/discovery';
import { selfHealingOptimizer } from '@greenops/optimizer';
import { autonomousReporter } from '@greenops/reporter';
import { prisma } from '@greenops/database';

const app = Fastify({ logger: true });

app.get('/health', async () => ({
  status: 'ok',
  service: 'scheduler',
  jobs: scheduler.getJobStatus(),
}));

// ── Get all job statuses ──────────────────────────────────────
app.get('/api/v1/scheduler/jobs', async () => ({
  success: true,
  data: scheduler.getJobStatus(),
}));

// ── Trigger specific job ──────────────────────────────────────
app.post('/api/v1/scheduler/trigger/:jobName', async (request, reply) => {
  const { jobName } = request.params as { jobName: string };
  try {
    await scheduler.triggerJob(jobName);
    return { success: true, message: `Job "${jobName}" triggered` };
  } catch (error) {
    return reply.status(404).send({ error: error instanceof Error ? error.message : 'Job not found' });
  }
});

// ── Manual full scan + optimize + report pipeline ─────────────
app.post('/api/v1/scheduler/full-cycle', async () => {
  console.log('[API] Manual full cycle triggered');

  const scanResults = await discoveryService.scanAllAccounts('MANUAL');
  const optimizeResult = await selfHealingOptimizer.runOptimizationCycle();
  const reportResult = await autonomousReporter.generateDailyReport();

  return {
    success: true,
    data: {
      scan: scanResults,
      optimization: optimizeResult,
      report: reportResult,
    },
  };
});

// ── System overview dashboard ─────────────────────────────────
app.get('/api/v1/overview', async () => {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    cloudAccounts,
    totalResources,
    wasteResources,
    todayActions,
    monthActions,
    recentScans,
    latestReport,
  ] = await Promise.all([
    prisma.cloudAccount.findMany({ where: { isActive: true } }),
    prisma.cloudResource.count(),
    prisma.cloudResource.count({
      where: { classification: { in: ['ZOMBIE', 'IDLE', 'OVERSIZED', 'UNATTACHED'] } },
    }),
    prisma.optimizationAction.aggregate({
      where: { createdAt: { gte: todayStart }, status: 'COMPLETED' },
      _sum: { costSavingUsd: true, carbonSavedKg: true },
      _count: true,
    }),
    prisma.optimizationAction.aggregate({
      where: { createdAt: { gte: monthStart }, status: 'COMPLETED' },
      _sum: { costSavingUsd: true, carbonSavedKg: true },
      _count: true,
    }),
    prisma.scanSession.findMany({
      orderBy: { startedAt: 'desc' },
      take: 5,
    }),
    prisma.sustainabilityReport.findFirst({
      orderBy: { reportDate: 'desc' },
    }),
  ]);

  return {
    success: true,
    data: {
      accounts: cloudAccounts.map((a) => ({
        provider: a.provider,
        accountId: a.accountId,
        name: a.accountName,
        environment: a.environment,
        lastScanAt: a.lastScanAt,
      })),
      resources: {
        total: totalResources,
        waste: wasteResources,
        efficiencyPercent: totalResources > 0
          ? ((1 - wasteResources / totalResources) * 100).toFixed(1)
          : '100.0',
      },
      today: {
        actionsExecuted: todayActions._count,
        costSavedUsd: todayActions._sum.costSavingUsd ?? 0,
        carbonSavedKg: todayActions._sum.carbonSavedKg ?? 0,
      },
      month: {
        actionsExecuted: monthActions._count,
        costSavedUsd: monthActions._sum.costSavingUsd ?? 0,
        carbonSavedKg: monthActions._sum.carbonSavedKg ?? 0,
        projectedAnnualUsd: ((monthActions._sum.costSavingUsd ?? 0) * 12),
      },
      recentScans,
      latestReport,
      scheduler: scheduler.getJobStatus(),
    },
  };
});

const start = async () => {
  // Initialize scheduler
  scheduler.initialize();

  const port = parseInt(process.env.PORT ?? '3000');
  await app.listen({ port, host: '0.0.0.0' });
  console.log(`[Scheduler API] listening on port ${port}`);
  scheduler.logJobStatus();
};

start().catch(console.error);
