import { useQuery } from '@tanstack/react-query';
import { api, type GuardrailRule, type DeploymentGate } from '../lib/api.js';
import { Shield, CheckCircle, XCircle, AlertTriangle, Lock, Globe, Leaf } from 'lucide-react';

export function GuardrailsPage() {
  const { data: rules, isLoading } = useQuery<GuardrailRule[]>({ queryKey: ['guardrails'], queryFn: api.getGuardrails });
  const { data: gates } = useQuery<DeploymentGate[]>({ queryKey: ['gates'], queryFn: api.getGates });

  if (isLoading) return <div className="flex items-center justify-center h-full"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600" /></div>;

  const sevIcon: Record<string, React.ReactNode> = {
    BLOCK: <XCircle size={16} className="text-red-500" />,
    ENFORCED: <Lock size={16} className="text-amber-500" />,
    REQUIRED: <CheckCircle size={16} className="text-green-500" />,
    RECOMMENDED: <AlertTriangle size={16} className="text-blue-500" />,
    POLICY: <Globe size={16} className="text-purple-500" />,
  };

  const recColor: Record<string, string> = {
    APPROVE: 'bg-green-50 border-green-200',
    BLOCK: 'bg-red-50 border-red-200',
    WARN: 'bg-amber-50 border-amber-200',
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Shield size={28} className="text-green-600" />
        <div>
          <h1 className="text-2xl font-bold">Safety Guardrails & Deployment Gates</h1>
          <p className="text-gray-500">Hardcoded safety rules + carbon-aware deployment gating</p>
        </div>
      </div>

      {/* ── Safety Rules ────────────────────────────────── */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><Lock size={18} /> Hardcoded Safety Rules</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(rules ?? []).map(r => (
            <div key={r.id} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
              <div className="mt-0.5">{sevIcon[r.severity] ?? <Shield size={16} className="text-gray-400" />}</div>
              <div className="flex-1">
                <div className="font-medium text-sm">{r.name}</div>
                <div className="text-xs text-gray-600">{r.desc}</div>
              </div>
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${r.severity === 'BLOCK' ? 'bg-red-100 text-red-700' : r.severity === 'ENFORCED' ? 'bg-amber-100 text-amber-700' : r.severity === 'REQUIRED' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                {r.severity}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Environment Matrix ─────────────────────────── */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-900 mb-3">Environment Protection Matrix</h2>
        <div className="grid grid-cols-5 gap-2">
          {['PRODUCTION', 'STAGING', 'DEVELOPMENT', 'SANDBOX', 'UNKNOWN'].map(env => {
            const blocked = env === 'PRODUCTION' || env === 'UNKNOWN';
            return (
              <div key={env} className={`p-3 rounded-lg border text-center ${blocked ? 'border-red-200 bg-red-50' : 'border-green-200 bg-green-50'}`}>
                <div className="text-xs font-medium">{env}</div>
                <div className={`text-xs mt-1 font-bold ${blocked ? 'text-red-600' : 'text-green-600'}`}>
                  {blocked ? '🚫 BLOCKED' : '✅ ALLOWED'}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Deployment Gates ───────────────────────────── */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><Leaf size={18} /> Recent Deployment Gate Evaluations</h2>
        <div className="space-y-3">
          {(gates ?? []).map(g => {
            let reasons: string[] = [];
            try { reasons = JSON.parse(g.reasons); } catch { reasons = [g.reasons]; }
            return (
              <div key={g.id} className={`p-4 rounded-lg border ${recColor[g.recommendation] ?? 'bg-gray-50 border-gray-200'}`}>
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <span className="font-semibold">{g.projectName}</span>
                    <span className="ml-2 text-xs text-gray-500 font-mono">{g.branch}/{g.commitSha}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold">{g.carbonScore}/100</span>
                    <span className={`text-xs font-bold px-2 py-1 rounded ${g.recommendation === 'APPROVE' ? 'bg-green-600 text-white' : g.recommendation === 'BLOCK' ? 'bg-red-600 text-white' : 'bg-amber-500 text-white'}`}>
                      {g.recommendation}
                    </span>
                  </div>
                </div>
                <div className="text-xs text-gray-600">Est. Carbon: {g.estimatedCarbonKg} kg CO₂</div>
                <div className="flex flex-wrap gap-1 mt-2">
                  {reasons.map((r, i) => (
                    <span key={i} className="text-xs bg-white border border-gray-200 rounded px-2 py-0.5">{r}</span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
