import Fastify from 'fastify';
import { autonomousReporter } from './reporter-service.js';
import { prisma } from '@greenops/database';

const app = Fastify({ logger: true });

app.get('/health', async () => ({ status: 'ok', service: 'reporter' }));

// ── Generate report on demand ──────────────────────────────────
app.post('/api/v1/reports/generate', async (request) => {
  const body = request.body as { date?: string };
  const reportDate = body.date ? new Date(body.date) : new Date();
  const result = await autonomousReporter.generateDailyReport(reportDate);
  return { success: true, data: result };
});

// ── Get recent reports ────────────────────────────────────────
app.get('/api/v1/reports', async (request) => {
  const query = request.query as { limit?: string };
  const limit = parseInt(query.limit ?? '30');

  const reports = await prisma.sustainabilityReport.findMany({
    orderBy: { reportDate: 'desc' },
    take: limit,
  });

  return { success: true, data: reports };
});

// ── Get specific report ───────────────────────────────────────
app.get('/api/v1/reports/:id', async (request) => {
  const { id } = request.params as { id: string };
  const report = await prisma.sustainabilityReport.findUnique({ where: { id } });
  if (!report) return { success: false, error: 'Report not found' };
  return { success: true, data: report };
});

// ── Get report HTML preview ───────────────────────────────────
app.get('/api/v1/reports/:id/html', async (request, reply) => {
  const { id } = request.params as { id: string };
  const report = await prisma.sustainabilityReport.findUnique({ where: { id } });
  if (!report?.reportHtml) {
    return reply.status(404).send({ error: 'Report HTML not available' });
  }
  reply.type('text/html');
  return report.reportHtml;
});

const start = async () => {
  const port = parseInt(process.env.PORT ?? '3004');
  await app.listen({ port, host: '0.0.0.0' });
  console.log(`[Reporter Service] listening on port ${port}`);
};

start().catch(console.error);
