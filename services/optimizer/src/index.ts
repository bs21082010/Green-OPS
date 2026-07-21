import Fastify from 'fastify';
import { selfHealingOptimizer } from './optimizer-service.js';
import { prisma } from '@greenops/database';

const app = Fastify({ logger: true });

app.get('/health', async () => ({ status: 'ok', service: 'optimizer' }));

// ── Trigger optimization cycle ────────────────────────────────
app.post('/api/v1/optimize/cycle', async () => {
  const result = await selfHealingOptimizer.runOptimizationCycle();
  return { success: true, data: result };
});

// ── Get pending optimizations (awaiting approval) ─────────────
app.get('/api/v1/optimize/pending', async (request) => {
  const query = request.query as { page?: string; limit?: string };
  const page = parseInt(query.page ?? '1');
  const limit = parseInt(query.limit ?? '20');

  const [items, total] = await Promise.all([
    prisma.optimizationAction.findMany({
      where: { status: 'PENDING_APPROVAL' },
      include: { resource: true, cloudAccount: true },
      orderBy: { aiConfidence: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.optimizationAction.count({ where: { status: 'PENDING_APPROVAL' } }),
  ]);

  return {
    success: true,
    data: {
      items,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    },
  };
});

// ── Get optimization history ──────────────────────────────────
app.get('/api/v1/optimize/history', async (request) => {
  const query = request.query as { status?: string; limit?: string };
  const limit = parseInt(query.limit ?? '50');

  const where = query.status ? { status: query.status as never } : {};

  const items = await prisma.optimizationAction.findMany({
    where,
    include: { resource: true },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });

  return { success: true, data: items };
});

// ── Dashboard stats ───────────────────────────────────────────
app.get('/api/v1/optimize/stats', async () => {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [todayActions, monthActions, wasteResources, totalResources] = await Promise.all([
    prisma.optimizationAction.aggregate({
      where: { createdAt: { gte: todayStart } },
      _sum: { costSavingUsd: true, carbonSavedKg: true },
      _count: true,
    }),
    prisma.optimizationAction.aggregate({
      where: { createdAt: { gte: monthStart } },
      _sum: { costSavingUsd: true, carbonSavedKg: true },
      _count: true,
    }),
    prisma.cloudResource.count({
      where: { classification: { in: ['ZOMBIE', 'IDLE', 'OVERSIZED', 'UNATTACHED'] } },
    }),
    prisma.cloudResource.count(),
  ]);

  return {
    success: true,
    data: {
      today: {
        actionsExecuted: todayActions._count,
        costSavedUsd: todayActions._sum.costSavingUsd ?? 0,
        carbonSavedKg: todayActions._sum.carbonSavedKg ?? 0,
      },
      month: {
        actionsExecuted: monthActions._count,
        costSavedUsd: monthActions._sum.costSavingUsd ?? 0,
        carbonSavedKg: monthActions._sum.carbonSavedKg ?? 0,
      },
      wasteResources,
      totalResources,
      wastePercent: totalResources > 0 ? ((wasteResources / totalResources) * 100).toFixed(1) : '0',
    },
  };
});

const start = async () => {
  const port = parseInt(process.env.PORT ?? '3002');
  await app.listen({ port, host: '0.0.0.0' });
  console.log(`[Optimizer Service] listening on port ${port}`);
};

start().catch(console.error);
