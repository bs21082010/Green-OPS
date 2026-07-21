import type {
  OptimizationDecision,
  DiscoveredResource,
  ResourceClassification,
  Environment,
} from '@greenops/shared';

interface AIDecisionPrompt {
  resource: {
    name: string;
    type: string;
    provider: string;
    environment: string;
    region: string;
    cpuUtilization?: number;
    memoryUtilization?: number;
    monthlyCostUsd?: number;
    tags?: Record<string, string>;
    lastActivity?: Date;
  };
  classification: ResourceClassification;
  wasteScore: number;
  zombieScore: number;
  idleScore: number;
  reasons: string[];
}

/**
 * AI Decision Engine for resource optimization.
 * Uses OpenAI for reasoning, with fallback to heuristic rules.
 */
export class AIDecisionEngine {
  private apiKey: string | undefined;
  private model: string;

  constructor() {
    this.apiKey = process.env.OPENAI_API_KEY;
    this.model = process.env.AI_MODEL ?? 'gpt-4o-mini';
  }

  async decide(params: AIDecisionPrompt): Promise<OptimizationDecision> {
    if (this.apiKey) {
      try {
        return await this.aiDecision(params);
      } catch (err) {
        console.error('[AI Decision] AI call failed, falling back to heuristic:', err);
      }
    }

    return this.heuristicDecision(params);
  }

  // ─── AI-Powered Decision ────────────────────────────────────

  private async aiDecision(params: AIDecisionPrompt): Promise<OptimizationDecision> {
    const prompt = this.buildPrompt(params);

    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        temperature: 0.1, // Low temperature for deterministic decisions
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: [
              'You are a cloud infrastructure optimization AI. Your job is to recommend',
              'the safest, most cost-effective action for cloud resources.',
              '',
              'RULES:',
              '- Never recommend production resource termination without explicit human approval',
              '- Prioritize STOP over TERMINATE when possible (reversible)',
              '- Consider carbon reduction alongside cost savings',
              '- Always provide confidence score (0-1)',
              '- If uncertain, recommend STOP with low confidence rather than TERMINATE',
              '',
              'Respond with JSON only:',
              '{"action":"STOP|TERMINATE|DOWNSIZE|DELETE|ARCHIVE","strategy":"description","confidence":0.0-1.0,"reasoning":"explanation","estimatedSavings":{"monthlyCostUsd":0,"carbonSavedKg":0},"riskLevel":"LOW|MEDIUM|HIGH|CRITICAL"}',
            ].join('\n'),
          },
          { role: 'user', content: prompt },
        ],
      }),
    });

    const data = (await resp.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };

    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error('No AI response content');

    const parsed = JSON.parse(content) as Omit<OptimizationDecision, 'resourceId' | 'requiresApproval'>;

    return {
      resourceId: params.resource.name,
      ...parsed,
      requiresApproval: parsed.riskLevel === 'HIGH' || parsed.riskLevel === 'CRITICAL' || parsed.confidence < 0.85,
    };
  }

  // ─── Heuristic Decision (fallback) ──────────────────────────

  private heuristicDecision(params: AIDecisionPrompt): OptimizationDecision {
    let action: OptimizationDecision['action'] = 'STOP';
    let confidence = 0.7;
    let riskLevel: OptimizationDecision['riskLevel'] = 'LOW';
    const strategy = params.reasons.join('; ');

    switch (params.classification) {
      case 'ZOMBIE':
        action = params.wasteScore > 0.9 ? 'TERMINATE' : 'STOP';
        confidence = params.zombieScore;
        riskLevel = params.resource.monthlyCostUsd
          && params.resource.monthlyCostUsd > 200 ? 'MEDIUM' : 'LOW';
        break;
      case 'IDLE':
        action = 'STOP';
        confidence = params.idleScore;
        riskLevel = 'LOW';
        break;
      case 'OVERSIZED':
        action = 'DOWNSIZE';
        confidence = 0.75;
        riskLevel = 'LOW';
        break;
      case 'UNATTACHED':
        action = 'DELETE';
        confidence = 0.9;
        riskLevel = 'LOW';
        break;
      default:
        action = 'STOP';
        confidence = 0.5;
        riskLevel = 'MEDIUM';
    }

    const estimatedSavings = {
      monthlyCostUsd: (params.resource.monthlyCostUsd ?? 50) * params.wasteScore,
      carbonSavedKg: params.wasteScore * 15, // ~15kg per wasted instance
    };

    return {
      resourceId: params.resource.name,
      action,
      strategy,
      confidence,
      reasoning: `Heuristic decision based on classification "${params.classification}" with wasteScore=${params.wasteScore.toFixed(3)}. ${strategy}`,
      estimatedSavings,
      requiresApproval: confidence < 0.85 || riskLevel === 'HIGH' || riskLevel === 'CRITICAL',
      riskLevel,
      aiDecision: {
        method: 'heuristic',
        inputs: params,
      },
    };
  }

  private buildPrompt(params: AIDecisionPrompt): string {
    return [
      `Resource: ${params.resource.name}`,
      `Type: ${params.resource.type}`,
      `Provider: ${params.resource.provider}`,
      `Environment: ${params.resource.environment}`,
      `Region: ${params.resource.region}`,
      `CPU: ${params.resource.cpuUtilization ?? 'N/A'}%`,
      `Memory: ${params.resource.memoryUtilization ?? 'N/A'}%`,
      `Monthly Cost: $${params.resource.monthlyCostUsd ?? 'unknown'}`,
      `Classification: ${params.classification}`,
      `Waste Score: ${params.wasteScore}`,
      `Zombie Score: ${params.zombieScore}`,
      `Idle Score: ${params.idleScore}`,
      `Reasons: ${params.reasons.join(', ')}`,
      `Tags: ${JSON.stringify(params.resource.tags ?? {})}`,
    ].join('\n');
  }
}

export const aiDecisionEngine = new AIDecisionEngine();
