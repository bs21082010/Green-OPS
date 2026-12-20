import { prisma } from '@greenops/database';
import {
  generateReportSummary,
  carbonToTreesEquivalent,
  carbonToCarMiles,
} from '@greenops/shared';
import type { DailyReport } from '@greenops/shared';
import { EmailChannel } from './channels/email.js';

/**
 * Autonomous Reporter — Generates and sends daily Sustainability Impact Statements.
 * Runs every 24 hours via the scheduler. Zero human intervention required.
 */
export class AutonomousReporter {
  private emailChannel = new EmailChannel();

  /**
   * Generate and distribute the daily sustainability report.
   */
  async generateDailyReport(reportDate?: Date): Promise<{
    reportId: string;
    emailSent: boolean;
    summary: DailyReport;
  }> {
    const date = reportDate ?? new Date();
    const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const endOfDay = new Date(startOfDay.getTime() + 86400 * 1000);
    const period = startOfDay.toISOString().split('T')[0]!;

    console.log(`[Reporter] Generating daily report for ${period}...`);

    // 1. Aggregate metrics from the past 24 hours
    const [
      totalScanned,
      wasteCounts,
      actionCounts,
      costSavings,
      carbonSavings,
      storageFreed,
      byProvider,
      topSavings,
    ] = await Promise.all([
      this.getTotalScanned(startOfDay),
      this.getWasteCounts(),
      this.getActionCounts(startOfDay, endOfDay),
      this.getCostSavings(startOfDay, endOfDay),
      this.getCarbonSavings(startOfDay, endOfDay),
      this.getStorageFreed(),
      this.getProviderBreakdown(startOfDay, endOfDay),
      this.getTopSavings(startOfDay, endOfDay),
    ]);

    const treesEquivalent = carbonToTreesEquivalent(carbonSavings.total);
    const computeHoursSaved = actionCounts.executed * 730 * 0.6; // Estimate

    const summary: DailyReport = {
      date: startOfDay,
      period,
      resourcesScanned: totalScanned,
      wasteFound: wasteCounts,
      actions: actionCounts,
      savings: {
        carbonSavedKg: carbonSavings.total,
        costSavedUsd: costSavings.total,
        treesEquivalent,
        storageFreedGb: storageFreed,
        computeHoursSaved,
        waterSavedLiters: carbonSavings.total * 100, // Rough estimate
      },
      byProvider,
      topSavings,
      summary: '',
    };

    // Generate human-readable summary
    summary.summary = generateReportSummary({
      resourcesScanned: totalScanned,
      wasteFound: wasteCounts.zombies + wasteCounts.idle + wasteCounts.oversized,
      costSavedUsd: costSavings.total,
      carbonSavedKg: carbonSavings.total,
      actionsSucceeded: actionCounts.succeeded,
      actionsBlocked: actionCounts.blocked,
    });

    // 2. Save report to database
    const report = await prisma.sustainabilityReport.upsert({
      where: { reportDate: startOfDay },
      create: {
        reportDate: startOfDay,
        period,
        reportType: 'DAILY',
        totalResourcesScanned: totalScanned,
        zombiesFound: wasteCounts.zombies,
        idleResources: wasteCounts.idle,
        oversizedResources: wasteCounts.oversized,
        totalWasteFound: wasteCounts.zombies + wasteCounts.idle + wasteCounts.oversized + wasteCounts.unattached,
        actionsAttempted: actionCounts.attempted,
        actionsSucceeded: actionCounts.succeeded,
        actionsFailed: actionCounts.failed,
        actionsBlocked: actionCounts.blocked,
        totalCostSavedUsd: costSavings.total,
        monthlyCostAvoidanceUsd: costSavings.total * 12,
        totalCarbonSavedKg: carbonSavings.total,
        carbonEquivalentTrees: treesEquivalent,
        totalStorageFreedGb: storageFreed,
        totalComputeHoursSaved: computeHoursSaved,
        awsSavingsUsd: byProvider.AWS?.costSavedUsd ?? 0,
        azureSavingsUsd: byProvider.AZURE?.costSavedUsd ?? 0,
        gcpSavingsUsd: byProvider.GCP?.costSavedUsd ?? 0,
        awsCarbonKg: byProvider.AWS?.carbonSavedKg ?? 0,
        azureCarbonKg: byProvider.AZURE?.carbonSavedKg ?? 0,
        gcpCarbonKg: byProvider.GCP?.carbonSavedKg ?? 0,
        summary: summary.summary,
        emailRecipients: this.getEmailRecipients(),
      },
      update: {
        totalResourcesScanned: totalScanned,
        zombiesFound: wasteCounts.zombies,
        idleResources: wasteCounts.idle,
        oversizedResources: wasteCounts.oversized,
        totalWasteFound: wasteCounts.zombies + wasteCounts.idle + wasteCounts.oversized + wasteCounts.unattached,
        actionsAttempted: actionCounts.attempted,
        actionsSucceeded: actionCounts.succeeded,
        actionsFailed: actionCounts.failed,
        actionsBlocked: actionCounts.blocked,
        totalCostSavedUsd: costSavings.total,
        monthlyCostAvoidanceUsd: costSavings.total * 12,
        totalCarbonSavedKg: carbonSavings.total,
        carbonEquivalentTrees: treesEquivalent,
        totalStorageFreedGb: storageFreed,
        totalComputeHoursSaved: computeHoursSaved,
        awsSavingsUsd: byProvider.AWS?.costSavedUsd ?? 0,
        azureSavingsUsd: byProvider.AZURE?.costSavedUsd ?? 0,
        gcpSavingsUsd: byProvider.GCP?.costSavedUsd ?? 0,
        awsCarbonKg: byProvider.AWS?.carbonSavedKg ?? 0,
        azureCarbonKg: byProvider.AZURE?.carbonSavedKg ?? 0,
        gcpCarbonKg: byProvider.GCP?.carbonSavedKg ?? 0,
        summary: summary.summary,
      },
    });

    // 3. Send email
    let emailSent = false;
    try {
      const html = this.buildReportHtml(summary, report.id);
      await this.emailChannel.send({
        to: this.getEmailRecipients(),
        cc: process.env.REPORT_CC?.split(','),
        subject: `🌱 Green-Ops Daily Report — ${period} | $${costSavings.total.toFixed(2)} saved, ${carbonSavings.total.toFixed(4)} kg CO₂e avoided`,
        html,
      });

      await prisma.sustainabilityReport.update({
        where: { id: report.id },
        data: {
          emailSentAt: new Date(),
          reportHtml: html,
        },
      });

      emailSent = true;
      console.log(`[Reporter] Report email sent successfully`);
    } catch (err) {
      console.error('[Reporter] Failed to send report email:', err);
    }

    // 4. Audit log
    await prisma.auditLog.create({
      data: {
        service: 'reporter',
        action: 'DAILY_REPORT_GENERATED',
        resourceType: 'SustainabilityReport',
        resourceId: report.id,
        details: {
          period,
          emailSent,
          resourcesScanned: totalScanned,
          costSavedUsd: costSavings.total,
          carbonSavedKg: carbonSavings.total,
        },
      },
    });

    return {
      reportId: report.id,
      emailSent,
      summary,
    };
  }

  // ─── Data Aggregation Queries ───────────────────────────────

  private async getTotalScanned(since: Date): Promise<number> {
    return prisma.cloudResource.count({
      where: { lastScannedAt: { gte: since } },
    });
  }

  private async getWasteCounts(): Promise<{
    zombies: number;
    idle: number;
    oversized: number;
    unattached: number;
  }> {
    const counts = await prisma.cloudResource.groupBy({
      by: ['classification'],
      where: { classification: { in: ['ZOMBIE', 'IDLE', 'OVERSIZED', 'UNATTACHED'] } },
      _count: true,
    });

    const map: Record<string, number> = {};
    for (const c of counts) {
      map[c.classification] = c._count;
    }

    return {
      zombies: map.ZOMBIE ?? 0,
      idle: map.IDLE ?? 0,
      oversized: map.OVERSIZED ?? 0,
      unattached: map.UNATTACHED ?? 0,
    };
  }

  private async getActionCounts(start: Date, end: Date) {
    const actions = await prisma.optimizationAction.groupBy({
      by: ['status'],
      where: { createdAt: { gte: start, lt: end } },
      _count: true,
    });

    const map: Record<string, number> = {};
    for (const a of actions) {
      map[a.status] = a._count;
    }

    return {
      attempted: Object.values(map).reduce((a, b) => a + b, 0),
      succeeded: (map.COMPLETED ?? 0),
      failed: (map.FAILED ?? 0),
      blocked: (map.BLOCKED_BY_GUARDRAIL ?? 0),
    };
  }

  private async getCostSavings(start: Date, end: Date) {
    const result = await prisma.optimizationAction.aggregate({
      where: {
        createdAt: { gte: start, lt: end },
        status: 'COMPLETED',
      },
      _sum: { costSavingUsd: true },
    });
    return { total: result._sum.costSavingUsd ?? 0 };
  }

  private async getCarbonSavings(start: Date, end: Date) {
    const result = await prisma.optimizationAction.aggregate({
      where: {
        createdAt: { gte: start, lt: end },
        status: 'COMPLETED',
      },
      _sum: { carbonSavedKg: true },
    });
    return { total: result._sum.carbonSavedKg ?? 0 };
  }

  private async getStorageFreed(): Promise<number> {
    const result = await prisma.optimizationAction.aggregate({
      where: { status: 'COMPLETED', type: { in: ['DELETE', 'ARCHIVE'] } },
      _sum: { estimatedMonthlySavingUsd: true },
    });
    return ((result._sum.estimatedMonthlySavingUsd ?? 0) / 0.023) || 0; // Convert $ to GB
  }

  private async getProviderBreakdown(start: Date, end: Date) {
    const byProvider = await prisma.optimizationAction.groupBy({
      by: ['cloudAccountId'],
      where: {
        createdAt: { gte: start, lt: end },
        status: 'COMPLETED',
      },
      _sum: { costSavingUsd: true, carbonSavedKg: true },
      _count: true,
    });

    const result: Record<string, { resourcesScanned: number; wasteFound: number; costSavedUsd: number; carbonSavedKg: number }> = {};

    for (const entry of byProvider) {
      const account = await prisma.cloudAccount.findUnique({
        where: { id: entry.cloudAccountId },
      });
      if (account) {
        result[account.provider] = {
          resourcesScanned: entry._count,
          wasteFound: entry._count,
          costSavedUsd: entry._sum.costSavingUsd ?? 0,
          carbonSavedKg: entry._sum.carbonSavedKg ?? 0,
        };
      }
    }

    return result as Record<'AWS' | 'AZURE' | 'GCP', { resourcesScanned: number; wasteFound: number; costSavedUsd: number; carbonSavedKg: number }>;
  }

  private async getTopSavings(start: Date, end: Date) {
    const actions = await prisma.optimizationAction.findMany({
      where: {
        createdAt: { gte: start, lt: end },
        status: 'COMPLETED',
      },
      include: { resource: true },
      orderBy: { costSavingUsd: 'desc' },
      take: 10,
    });

    return actions.map((a) => ({
      resourceId: a.resource.externalId,
      resourceName: a.resource.name ?? a.resource.externalId,
      provider: a.resource.provider,
      action: a.type,
      savingsUsd: a.costSavingUsd ?? 0,
    }));
  }

  // ─── Email HTML Builder ─────────────────────────────────────

  private buildReportHtml(report: DailyReport, reportId: string): string {
    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; margin: 0; padding: 20px; background: #f5f5f5; }
    .container { max-width: 680px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #059669, #10b981); padding: 32px; text-align: center; color: white; }
    .header h1 { margin: 0; font-size: 24px; }
    .header p { margin: 8px 0 0; opacity: 0.9; }
    .stats { display: flex; gap: 16px; padding: 24px; }
    .stat { flex: 1; text-align: center; padding: 16px; background: #f0fdf4; border-radius: 8px; }
    .stat-value { font-size: 28px; font-weight: bold; color: #059669; }
    .stat-label { font-size: 12px; color: #666; margin-top: 4px; }
    .section { padding: 0 24px 24px; }
    .section h2 { font-size: 16px; color: #374151; border-bottom: 1px solid #e5e7eb; padding-bottom: 8px; }
    .action-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f3f4f6; }
    .footer { background: #f9fafb; padding: 16px 24px; text-align: center; font-size: 12px; color: #9ca3af; }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; }
    .badge-success { background: #d1fae5; color: #065f46; }
    .badge-warning { background: #fef3c7; color: #92400e; }
    .badge-danger { background: #fee2e2; color: #991b1b; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🌱 Zero-Touch Green-Ops Daily Report</h1>
      <p>${report.period} — Autonomous Sustainability Impact Statement</p>
    </div>

    <div class="stats">
      <div class="stat">
        <div class="stat-value">$${report.savings.costSavedUsd.toFixed(0)}</div>
        <div class="stat-label">Cost Saved Today</div>
      </div>
      <div class="stat">
        <div class="stat-value">${report.savings.carbonSavedKg.toFixed(2)}</div>
        <div class="stat-label">kg CO₂e Avoided</div>
      </div>
      <div class="stat">
        <div class="stat-value">${report.actions.succeeded}</div>
        <div class="stat-label">Actions Executed</div>
      </div>
    </div>

    <div class="section">
      <h2>Resource Scan Summary</h2>
      <div class="action-row">
        <span>Total Resources Scanned</span>
        <strong>${report.resourcesScanned.toLocaleString()}</strong>
      </div>
      <div class="action-row">
        <span>Zombie Resources</span>
        <span class="badge badge-danger">${report.wasteFound.zombies}</span>
      </div>
      <div class="action-row">
        <span>Idle Resources</span>
        <span class="badge badge-warning">${report.wasteFound.idle}</span>
      </div>
      <div class="action-row">
        <span>Oversized Resources</span>
        <span class="badge badge-warning">${report.wasteFound.oversized}</span>
      </div>
      <div class="action-row">
        <span>Annualized Cost Avoidance</span>
        <strong style="color:#059669">$${report.savings.costSavedUsd.toFixed(0)}/mo ($${(report.savings.costSavedUsd * 12).toFixed(0)}/yr)</strong>
      </div>
    </div>

    <div class="section">
      <h2>Environmental Impact</h2>
      <div class="action-row">
        <span>🌳 Trees Equivalent</span>
        <strong>${report.savings.treesEquivalent}</strong>
      </div>
      <div class="action-row">
        <span>🚗 Car Miles Equivalent</span>
        <strong>${carbonToCarMiles(report.savings.carbonSavedKg)}</strong>
      </div>
      <div class="action-row">
        <span>💾 Storage Freed</span>
        <strong>${report.savings.storageFreedGb.toFixed(1)} GB</strong>
      </div>
    </div>

    ${report.topSavings.length > 0 ? `
    <div class="section">
      <h2>Top Optimizations</h2>
      ${report.topSavings.slice(0, 5).map((s) => `
      <div class="action-row">
        <span>${s.resourceName} (${s.provider})</span>
        <span><span class="badge badge-success">${s.action}</span> $${s.savingsUsd.toFixed(2)}/mo</span>
      </div>
      `).join('')}
    </div>
    ` : ''}

    ${report.actions.blocked > 0 ? `
    <div class="section">
      <h2>Guardrails Activity</h2>
      <div class="action-row">
        <span>Actions Blocked by Safety Guardrails</span>
        <span class="badge badge-warning">${report.actions.blocked}</span>
      </div>
      <p style="font-size:12px;color:#666;margin-top:8px;">
        These actions were blocked to protect production environments, 
        database services, and resources with compliance tags.
      </p>
    </div>
    ` : ''}

    <div class="footer">
      <p>Generated autonomously by Zero-Touch Green-Ops Engine</p>
      <p>Report ID: ${reportId} | No human intervention required</p>
    </div>
  </div>
</body>
</html>`;
  }

  private getEmailRecipients(): string[] {
    const recipients = process.env.REPORT_RECIPIENTS || process.env.REPORT_RECIPEINTS;
    return recipients ? recipients.split(',').map((e) => e.trim()) : [];
  }
}

export const autonomousReporter = new AutonomousReporter();
