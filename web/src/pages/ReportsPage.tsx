import { useQuery } from '@tanstack/react-query';
import { api, type ComplianceReport, type HardwareAsset } from '../lib/api.js';
import { FileText, Recycle, TrendingDown, AlertCircle } from 'lucide-react';

export function ReportsPage() {
  const { data: compliance, isLoading } = useQuery<ComplianceReport[]>({ queryKey: ['compliance'], queryFn: api.getCompliance });
  const { data: hardware } = useQuery<HardwareAsset[]>({ queryKey: ['circular'], queryFn: api.getCircular });

  if (isLoading) return <div className="flex items-center justify-center h-[50vh]"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600" /></div>;

  const statusColor: Record<string, string> = {
    READY: 'bg-green-100 text-green-700',
    DRAFT: 'bg-amber-100 text-amber-700',
    SUBMITTED: 'bg-blue-100 text-blue-700',
  };

  const hwStatusColor: Record<string, string> = {
    ACTIVE: 'bg-green-100 text-green-700',
    REUSED: 'bg-blue-100 text-blue-700',
    REFURBISHED: 'bg-purple-100 text-purple-700',
    RECYCLED: 'bg-cyan-100 text-cyan-700',
    E_WASTE: 'bg-red-100 text-red-700',
  };

  const totalEmbodied = (hardware ?? []).reduce((s, h) => s + h.embodiedCarbonKg, 0);
  const totalRecycled = (hardware ?? []).reduce((s, h) => s + h.recycledKg, 0);
  const totalEwaste = (hardware ?? []).reduce((s, h) => s + h.eWasteKg, 0);
  const reusedCount = (hardware ?? []).filter(h => h.status === 'REUSED' || h.status === 'REFURBISHED').length;

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold">Compliance & Circular Economy</h1>
        <p className="text-sm text-gray-500">ESG reporting, hardware lifecycle tracking, and regulatory compliance</p>
      </div>

      {/* ── Circular Economy Overview ──────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
        <div className="bg-white rounded-xl border border-gray-200 p-3 sm:p-4">
          <div className="flex items-center gap-2 mb-1"><Recycle size={16} className="text-green-600 shrink-0" /><span className="text-xs text-gray-500 truncate">Total Assets</span></div>
          <div className="text-xl sm:text-2xl font-bold">{hardware?.length ?? 0}</div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-3 sm:p-4">
          <div className="flex items-center gap-2 mb-1"><TrendingDown size={16} className="text-blue-600 shrink-0" /><span className="text-xs text-gray-500 truncate">Reused / Refurb.</span></div>
          <div className="text-xl sm:text-2xl font-bold text-blue-600">{reusedCount}</div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-3 sm:p-4">
          <div className="flex items-center gap-2 mb-1"><Recycle size={16} className="text-cyan-600 shrink-0" /><span className="text-xs text-gray-500 truncate">Recycled (kg)</span></div>
          <div className="text-xl sm:text-2xl font-bold text-cyan-600">{totalRecycled}</div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-3 sm:p-4">
          <div className="flex items-center gap-2 mb-1"><AlertCircle size={16} className="text-red-600 shrink-0" /><span className="text-xs text-gray-500 truncate">E-Waste (kg)</span></div>
          <div className="text-xl sm:text-2xl font-bold text-red-600">{totalEwaste}</div>
        </div>
      </div>

      {/* ── Hardware Lifecycle Table ───────────────────── */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5">
        <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2 text-sm sm:text-base"><Recycle size={18} /> Hardware Lifecycle Inventory</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b bg-gray-50">
                <th className="p-2 whitespace-nowrap">Asset</th>
                <th className="p-2 whitespace-nowrap hidden sm:table-cell">Category</th>
                <th className="p-2 whitespace-nowrap hidden md:table-cell">Age</th>
                <th className="p-2 whitespace-nowrap">Status</th>
                <th className="p-2 whitespace-nowrap">Embodied CO₂</th>
                <th className="p-2 whitespace-nowrap hidden lg:table-cell">Reuses</th>
                <th className="p-2 whitespace-nowrap hidden lg:table-cell">Dept</th>
              </tr>
            </thead>
            <tbody>
              {(hardware ?? []).map(h => (
                <tr key={h.id} className="border-b last:border-0 hover:bg-gray-50">
                  <td className="p-2">
                    <div className="font-medium text-xs sm:text-sm truncate max-w-[120px] sm:max-w-none">{h.name}</div>
                    <div className="text-[10px] sm:text-xs text-gray-400 truncate">{h.assetTag} · {h.manufacturer}</div>
                  </td>
                  <td className="p-2 text-[10px] sm:text-xs hidden sm:table-cell">{h.category}</td>
                  <td className="p-2 text-[10px] sm:text-xs hidden md:table-cell">{h.currentAge.toFixed(1)} yrs</td>
                  <td className="p-2"><span className={`text-[10px] sm:text-xs font-medium px-1.5 sm:px-2 py-0.5 rounded-full ${hwStatusColor[h.status] ?? 'bg-gray-100 text-gray-600'}`}>{h.status}</span></td>
                  <td className="p-2 text-[10px] sm:text-xs">{h.embodiedCarbonKg} kg</td>
                  <td className="p-2 text-[10px] sm:text-xs hidden lg:table-cell">{h.reuseCount}</td>
                  <td className="p-2 text-[10px] sm:text-xs hidden lg:table-cell">{h.department ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 text-xs text-gray-500">Total embodied carbon: {totalEmbodied.toLocaleString()} kg CO₂</div>
      </div>

      {/* ── Compliance Reports ─────────────────────────── */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5">
        <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2 text-sm sm:text-base"><FileText size={18} /> Compliance Reports</h2>
        <div className="space-y-3">
          {(compliance ?? []).map(c => (
            <div key={c.id} className="p-3 sm:p-4 bg-gray-50 rounded-lg border border-gray-200">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold text-sm">{c.title}</div>
                  <div className="text-xs sm:text-sm text-gray-500 mt-1">{c.framework} · {c.period}</div>
                </div>
                <span className={`text-[10px] sm:text-xs font-medium px-2 py-1 rounded-full shrink-0 ${statusColor[c.complianceStatus] ?? 'bg-gray-100 text-gray-600'}`}>
                  {c.complianceStatus}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-gray-600 mt-2">{c.summary}</p>
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 text-center">
                <div className="p-2 bg-white rounded border border-gray-200">
                  <div className="text-sm font-bold">{c.totalCarbonKg.toFixed(1)}</div>
                  <div className="text-[10px] text-gray-500">Total CO₂</div>
                </div>
                <div className="p-2 bg-white rounded border border-gray-200">
                  <div className="text-sm font-bold">{c.totalScope1Kg.toFixed(1)}</div>
                  <div className="text-[10px] text-gray-500">Scope 1</div>
                </div>
                <div className="p-2 bg-white rounded border border-gray-200">
                  <div className="text-sm font-bold">{c.totalScope2Kg.toFixed(1)}</div>
                  <div className="text-[10px] text-gray-500">Scope 2</div>
                </div>
                <div className="p-2 bg-white rounded border border-gray-200">
                  <div className="text-sm font-bold">{c.totalScope3Kg.toFixed(1)}</div>
                  <div className="text-[10px] text-gray-500">Scope 3</div>
                </div>
              </div>
              <div className="mt-2 flex flex-col xs:flex-row gap-1 xs:gap-4 text-[10px] sm:text-xs text-gray-500">
                <span>Renewable: <b>{c.totalRenewablePct}%</b></span>
                <span>Reduction: <b className={c.reductionPct > 0 ? 'text-green-600' : 'text-red-600'}>{c.reductionPct > 0 ? '-' : '+'}{Math.abs(c.reductionPct)}%</b></span>
              </div>
            </div>
          ))}
        </div>
        {(compliance ?? []).length === 0 && <div className="text-center py-8 text-gray-400">No compliance reports generated yet.</div>}
      </div>
    </div>
  );
}
