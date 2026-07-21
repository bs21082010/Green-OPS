import { CronJob } from 'cron';
import { discoveryService } from '@greenops/discovery';
import { prisma } from '@greenops/database';
import { autonomousReporter } from '@greenops/reporter';
import { selfHealingOptimizer } from '@greenops/optimizer';

/**
 * Scheduler Service — The Orchestrator
 *
 * Manages all autonomous cron jobs for the Green-Ops Engine:
 * - SCAN: Every 30 min → scan all cloud accounts
 * - OPTIMIZE: Every hour → run AI optimization cycle
 * - REPORT: Daily at 8 AM → generate & email sustainability report
 * - CLEANUP: Weekly → clean old data
 */
export class Scheduler {
  private jobs: Map<string, CronJob> = new Map();
  private running: Map<string, boolean> = new Map();

  /**
   * Initialize all cron jobs with their configured schedules.
   */
  initialize(): void {
    console.log('[Scheduler] Initializing autonomous jobs...');

    // ── Job 1: Cloud Discovery Scan ──────────────────────────
    const scanCron = process.env.SCAN_CRON ?? '*/30 * * * *'; // Every 30 min
    this.registerJob('discovery-scan', scanCron, async () => {
      console.log('[Scheduler] Starting scheduled cloud discovery scan...');
      const results = await discoveryService.scanAllAccounts('SCHEDULED');
      const totalResources = results.reduce((sum, r) => sum + r.resourcesFound, 0);
      const totalWaste = results.reduce((sum, r) => sum + r.zombiesFound + r.idleFound + r.wasteFound, 0);
      console.log(
        `[Scheduler] Scan complete: ${totalResources} resources found, ${totalWaste} waste identified across ${results.length} regions`,
      );
    });

    // ── Job 2: Self-Healing Optimization ─────────────────────
    const optimizeCron = process.env.OPTIMIZE_CRON ?? '0 * * * *'; // Every hour
    this.registerJob('optimization-cycle', optimizeCron, async () => {
      console.log('[Scheduler] Starting scheduled optimization cycle...');
      const result = await selfHealingOptimizer.runOptimizationCycle();
      console.log(
        `[Scheduler] Optimization complete: ${result.executed} executed, ${result.blocked} blocked, $${result.totalSavingsUsd.toFixed(2)} saved`,
      );
    });

    // ── Job 3: Daily Sustainability Report ────────────────────
    const reportCron = process.env.REPORT_CRON ?? '0 8 * * *'; // Daily at 8 AM
    this.registerJob('daily-report', reportCron, async () => {
      console.log('[Scheduler] Generating daily sustainability report...');
      const result = await autonomousReporter.generateDailyReport();
      console.log(
        `[Scheduler] Report ${result.reportId} generated, email sent: ${result.emailSent}`,
      );
    });

    // ── Job 4: Weekly Cleanup ─────────────────────────────────
    const cleanupCron = process.env.CLEANUP_CRON ?? '0 2 * * 0'; // Weekly Sunday 2 AM
    this.registerJob('weekly-cleanup', cleanupCron, async () => {
      console.log('[Scheduler] Running weekly cleanup...');
      await this.runCleanup();
      console.log('[Scheduler] Cleanup complete');
    });

    console.log(`[Scheduler] ${this.jobs.size} jobs registered`);
    this.logJobStatus();
  }

  /**
   * Register and start a cron job.
   */
  private registerJob(
    name: string,
    cronExpression: string,
    onTick: () => Promise<void>,
  ): void {
    const job = new CronJob(
      cronExpression,
      async () => {
        if (this.running.get(name)) {
          console.log(`[Scheduler] Skipping ${name} — previous run still active`);
          return;
        }

        this.running.set(name, true);
        const startTime = Date.now();

        try {
          await onTick();
        } catch (error) {
          console.error(`[Scheduler] Job "${name}" failed:`, error);

          // Audit log the failure
          try {
            await prisma.auditLog.create({
              data: {
                service: 'scheduler',
                action: 'JOB_FAILED',
                details: {
                  job: name,
                  error: error instanceof Error ? error.message : 'Unknown error',
                  duration: Date.now() - startTime,
                },
              },
            });
          } catch {
            // Don't crash on audit log failure
          }
        } finally {
          this.running.set(name, false);

          // Audit log success
          try {
            await prisma.auditLog.create({
              data: {
                service: 'scheduler',
                action: 'JOB_COMPLETED',
                details: {
                  job: name,
                  duration: Date.now() - startTime,
                },
              },
            });
          } catch {
            // Don't crash on audit log failure
          }
        }
      },
      null, // onComplete
      false, // start
      'UTC', // timezone
    );

    this.jobs.set(name, job);
    job.start();
  }

  /**
   * Weekly cleanup — archive old data, purge expired records.
   */
  private async runCleanup(): Promise<void> {
    const ninetyDaysAgo = new Date(Date.now() - 90 * 86400 * 1000);
    const thirtyDaysAgo = new Date(Date.now() - 30 * 86400 * 1000);

    // Archive old scan results
    const oldResults = await prisma.scanResult.deleteMany({
      where: { detectedAt: { lt: thirtyDaysAgo } },
    });
    console.log(`[Scheduler] Deleted ${oldResults.count} old scan results`);

    // Archive old audit logs (keep 90 days)
    const oldLogs = await prisma.auditLog.deleteMany({
      where: { timestamp: { lt: ninetyDaysAgo } },
    });
    console.log(`[Scheduler] Deleted ${oldLogs.count} old audit logs`);

    // Clean expired forecasts
    const expiredForecasts = await prisma.$executeRaw`
      UPDATE "RefreshForecast" SET status = 'EXPIRED'
      WHERE status = 'PENDING' AND "predictedDate" < NOW() - INTERVAL '30 days'
    `;
    console.log(`[Scheduler] Expired ${expiredForecasts} old forecasts`);
  }

  /**
   * Start all jobs.
   */
  startAll(): void {
    for (const [name, job] of this.jobs) {
      job.start();
      console.log(`[Scheduler] Started job: ${name}`);
    }
  }

  /**
   * Stop all jobs.
   */
  stopAll(): void {
    for (const [name, job] of this.jobs) {
      job.stop();
      console.log(`[Scheduler] Stopped job: ${name}`);
    }
  }

  /**
   * Trigger a specific job immediately (for manual/API triggers).
   */
  async triggerJob(name: string): Promise<void> {
    const job = this.jobs.get(name);
    if (!job) throw new Error(`Job "${name}" not found`);

    console.log(`[Scheduler] Manually triggering job: ${name}`);
    await job.fireOnTick();
  }

  /**
   * Get status of all registered jobs.
   */
  logJobStatus(): void {
    console.log('[Scheduler] Job Status:');
    for (const [name, job] of this.jobs) {
      const running = this.running.get(name) ?? false;
      console.log(`  ${name}: ${running ? 'RUNNING' : 'IDLE'} | next: ${job.nextDate()?.toISO()}`);
    }
  }

  getJobStatus(): Array<{ name: string; running: boolean; nextRun: string | null }> {
    return Array.from(this.jobs.entries()).map(([name, job]) => ({
      name,
      running: this.running.get(name) ?? false,
      nextRun: job.nextDate()?.toISO() ?? null,
    }));
  }
}

export const scheduler = new Scheduler();
