import Fastify from 'fastify';
import { discoveryService } from './discovery-service.js';

const app = Fastify({ logger: true });

app.get('/health', async () => ({ status: 'ok', service: 'discovery' }));

app.post('/api/v1/scan', async (request, reply) => {
  const body = request.body as { cloudAccountId?: string; region?: string };
  if (!body.cloudAccountId) {
    return reply.status(400).send({ error: 'cloudAccountId is required' });
  }

  const result = await discoveryService.executeScan({
    cloudAccountId: body.cloudAccountId,
    provider: 'AWS',
    accountId: '',
    region: body.region ?? 'us-east-1',
    triggerType: 'MANUAL',
  });

  return { success: true, data: result };
});

app.post('/api/v1/scan/all', async () => {
  const results = await discoveryService.scanAllAccounts('MANUAL');
  return { success: true, data: results };
});

app.get('/api/v1/scan/status', async () => {
  const { prisma } = await import('@greenops/database');
  const recentScans = await prisma.scanSession.findMany({
    orderBy: { startedAt: 'desc' },
    take: 10,
  });
  return { success: true, data: recentScans };
});

const start = async () => {
  const port = parseInt(process.env.PORT ?? '3001');
  await app.listen({ port, host: '0.0.0.0' });
  console.log(`[Discovery Service] listening on port ${port}`);
};

start().catch(console.error);
