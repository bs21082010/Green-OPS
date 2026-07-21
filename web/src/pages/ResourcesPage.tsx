import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, type Resource } from '../lib/api.js';
import { useState } from 'react';
import { Search, Filter, Play, RefreshCw, Download, ExternalLink, Power, Globe } from 'lucide-react';

const CLASS_COLORS: Record<string, { bg: string; text: string }> = {
  ZOMBIE: { bg: '#DC262620', text: '#DC2626' },
  IDLE: { bg: '#F59E0B20', text: '#F59E0B' },
  OVERSIZED: { bg: '#F9731620', text: '#F97316' },
  UNATTACHED: { bg: '#8B5CF620', text: '#8B5CF6' },
  EFFICIENT: { bg: '#10B98120', text: '#10B981' },
  UNKNOWN: { bg: '#6B728020', text: '#6B7280' },
};

const GREEN_LINKS = [
  { label: 'Green Software Foundation', url: 'https://greensoftware.foundation', desc: 'Principles & tools for sustainable software' },
  { label: 'Carbon Aware SDK', url: 'https://github.com/Green-Software-Foundation/carbon-aware-sdk', desc: 'Carbon-aware workload scheduling' },
  { label: 'Cloud Carbon Footprint', url: 'https://www.cloudcarbonfootprint.org', desc: 'Open-source cloud carbon tracking' },
  { label: 'Electricity Maps', url: 'https://electricitymaps.com', desc: 'Real-time grid carbon intensity data' },
  { label: 'GHG Protocol', url: 'https://ghgprotocol.org', desc: 'Scope 1/2/3 emissions accounting standard' },
  { label: 'EPA Carbon Calculator', url: 'https://www.epa.gov/ghgemissions', desc: 'US EPA emissions factors & calculators' },
  { label: 'ISO 14064', url: 'https://www.iso.org/standard/66453.html', desc: 'GHG quantification & reporting standard' },
  { label: 'WattTime API', url: 'https://www.watttime.org', desc: 'Marginal emissions data API' },
];

export function ResourcesPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [providerFilter, setProviderFilter] = useState('');
  const [envFilter, setEnvFilter] = useState('');
  const [showLinks, setShowLinks] = useState(false);

  const { data: resp, isLoading } = useQuery({
    queryKey: ['resources'],
    queryFn: () => api.getResources(),
    refetchInterval: 30_000,
  });

  const scanMutation = useMutation({
    mutationFn: () => api.triggerScan(),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['resources'] }); queryClient.invalidateQueries({ queryKey: ['overview'] }); },
  });

  const optimizeMutation = useMutation({
    mutationFn: () => api.triggerOptimize(),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['resources'] }); queryClient.invalidateQueries({ queryKey: ['overview'] }); },
  });

  const resources: Resource[] = resp?.data ?? [];
  const total = resp?.total ?? resources.length;

  const filtered = resources.filter(r => {
    if (search && !(r.name ?? r.externalId).toLowerCase().includes(search.toLowerCase())) return false;
    if (classFilter && r.classification !== classFilter) return false;
    if (providerFilter && r.provider !== providerFilter) return false;
    if (envFilter && r.environment !== envFilter) return false;
    return true;
  });

  const wasteCount = resources.filter(r => ['ZOMBIE', 'IDLE', 'OVERSIZED', 'UNATTACHED'].includes(r.classification)).length;

  if (isLoading) return <div className="flex items-center justify-center h-[50vh]"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600" /></div>;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* ── Header ─────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold">Cloud Resources</h1>
          <p className="text-sm text-gray-500">{total} resources discovered · {wasteCount} flagged as waste</p>
        </div>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <button onClick={() => scanMutation.mutate()} disabled={scanMutation.isPending}
            className="flex items-center justify-center gap-2 px-3 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-400 text-white rounded-lg text-xs sm:text-sm font-semibold transition-colors flex-1 sm:flex-none">
            <RefreshCw size={14} className={scanMutation.isPending ? 'animate-spin' : ''} />
            <span className="hidden xs:inline">{scanMutation.isPending ? 'Scanning...' : 'Scan All'}</span>
            <span className="xs:hidden">{scanMutation.isPending ? '...' : 'Scan'}</span>
          </button>
          <button onClick={() => optimizeMutation.mutate()} disabled={optimizeMutation.isPending}
            className="flex items-center justify-center gap-2 px-3 py-2 bg-green-600 hover:bg-green-500 disabled:bg-gray-400 text-white rounded-lg text-xs sm:text-sm font-semibold transition-colors flex-1 sm:flex-none">
            <Play size={14} />
            <span className="hidden xs:inline">{optimizeMutation.isPending ? 'Optimizing...' : 'Optimize'}</span>
            <span className="xs:hidden">Opt.</span>
          </button>
          <button onClick={() => setShowLinks(!showLinks)}
            className="flex items-center justify-center gap-2 px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs sm:text-sm font-medium transition-colors flex-1 sm:flex-none">
            <ExternalLink size={14} />
            <span className="hidden xs:inline">Green Links</span>
            <span className="xs:hidden">Links</span>
          </button>
        </div>
      </div>

      {/* ── Results Banner ──────────────────────────────── */}
      {scanMutation.isSuccess ? (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs sm:text-sm">
          <b>Scan complete:</b> {((scanMutation.data as any)?.data as any[])?.map?.((a: any) => `${a.name}: ${a.total} resources, ${a.waste} waste`).join(' · ') ?? 'OK'}
        </div>
      ) : null}
      {optimizeMutation.isSuccess ? (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-xs sm:text-sm">
          <b>Optimization:</b> {(optimizeMutation.data as any)?.data?.executed ?? 0} executed, {(optimizeMutation.data as any)?.data?.blocked ?? 0} blocked
        </div>
      ) : null}

      {/* ── External Links Panel ───────────────────────── */}
      {showLinks && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5">
          <h2 className="font-semibold text-gray-900 mb-3 flex items-center gap-2 text-sm sm:text-base"><Globe size={18} /> GreenOps & Sustainability Resources</h2>
          <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
            {GREEN_LINKS.map(link => (
              <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer"
                className="p-3 bg-gray-50 hover:bg-green-50 border border-gray-200 hover:border-green-300 rounded-lg transition-colors group">
                <div className="flex items-center gap-1.5 text-sm font-medium text-gray-900 group-hover:text-green-700">
                  <ExternalLink size={12} className="text-gray-400 group-hover:text-green-600 shrink-0" />
                  <span className="truncate">{link.label}</span>
                </div>
                <div className="text-xs text-gray-500 mt-1">{link.desc}</div>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* ── Filters ────────────────────────────────────── */}
      <div className="bg-white rounded-xl border border-gray-200 p-3 flex flex-col xs:flex-row flex-wrap gap-2 sm:gap-3 items-stretch xs:items-center">
        <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2 flex-1 min-w-0">
          <Search size={14} className="text-gray-400 shrink-0" />
          <input type="text" placeholder="Search resources..." value={search} onChange={e => setSearch(e.target.value)}
            className="bg-transparent text-sm outline-none w-full min-w-0" />
        </div>
        <div className="flex flex-wrap gap-2">
          <FilterSelect value={classFilter} onChange={setClassFilter}
            options={[{ v: '', l: 'All Classes' }, { v: 'ZOMBIE', l: 'Zombie' }, { v: 'IDLE', l: 'Idle' }, { v: 'OVERSIZED', l: 'Oversized' }, { v: 'UNATTACHED', l: 'Unattached' }, { v: 'EFFICIENT', l: 'Efficient' }]} />
          <FilterSelect value={providerFilter} onChange={setProviderFilter}
            options={[{ v: '', l: 'Provider' }, { v: 'AWS', l: 'AWS' }, { v: 'AZURE', l: 'Azure' }, { v: 'GCP', l: 'GCP' }]} />
          <FilterSelect value={envFilter} onChange={setEnvFilter}
            options={[{ v: '', l: 'Env' }, { v: 'PRODUCTION', l: 'Production' }, { v: 'STAGING', l: 'Staging' }, { v: 'DEVELOPMENT', l: 'Dev' }, { v: 'SANDBOX', l: 'Sandbox' }]} />
        </div>
        {(search || classFilter || providerFilter || envFilter) && (
          <button onClick={() => { setSearch(''); setClassFilter(''); setProviderFilter(''); setEnvFilter(''); }}
            className="text-xs text-red-500 hover:text-red-700 font-medium shrink-0">Clear</button>
        )}
      </div>

      {/* ── Resource Summary Bar ───────────────────────── */}
      <div className="grid grid-cols-5 gap-1 sm:gap-2">
        {['ZOMBIE', 'IDLE', 'OVERSIZED', 'UNATTACHED', 'EFFICIENT'].map(cls => {
          const count = resources.filter(r => r.classification === cls).length;
          const col = CLASS_COLORS[cls];
          return (
            <button key={cls} onClick={() => setClassFilter(classFilter === cls ? '' : cls)}
              className={`p-2 sm:p-3 rounded-lg border text-center transition-all ${classFilter === cls ? 'border-gray-400 bg-gray-100 ring-2 ring-gray-300' : 'border-gray-200 bg-white hover:bg-gray-50'}`}>
              <div className="text-sm sm:text-lg font-bold" style={{ color: col.text }}>{count}</div>
              <div className="text-[10px] sm:text-xs text-gray-500 truncate">{cls.charAt(0) + cls.slice(1).toLowerCase()}</div>
            </button>
          );
        })}
      </div>

      {/* ── Resource Table ─────────────────────────────── */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b bg-gray-50">
                <th className="p-2 sm:p-3 whitespace-nowrap">Resource</th>
                <th className="p-2 sm:p-3 whitespace-nowrap hidden sm:table-cell">Provider</th>
                <th className="p-2 sm:p-3 whitespace-nowrap hidden md:table-cell">Env</th>
                <th className="p-2 sm:p-3 whitespace-nowrap">Class.</th>
                <th className="p-2 sm:p-3 whitespace-nowrap">Waste</th>
                <th className="p-2 sm:p-3 whitespace-nowrap hidden lg:table-cell">Green</th>
                <th className="p-2 sm:p-3 whitespace-nowrap">Carbon</th>
                <th className="p-2 sm:p-3 whitespace-nowrap hidden sm:table-cell">CPU</th>
                <th className="p-2 sm:p-3 whitespace-nowrap">Cost</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(r => {
                const col = CLASS_COLORS[r.classification] ?? CLASS_COLORS.UNKNOWN;
                const envBadge = r.environment === 'PRODUCTION' ? 'bg-red-100 text-red-700' : r.environment === 'STAGING' ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700';
                return (
                  <tr key={r.id} className="border-b last:border-0 hover:bg-gray-50">
                    <td className="p-2 sm:p-3">
                      <div className="font-medium text-xs sm:text-sm truncate max-w-[120px] sm:max-w-none">{r.name ?? r.externalId}</div>
                      <div className="text-[10px] sm:text-xs text-gray-400 truncate">{r.service} · {r.region}</div>
                    </td>
                    <td className="p-2 sm:p-3 font-medium text-[10px] sm:text-xs hidden sm:table-cell">{r.provider}</td>
                    <td className="p-2 sm:p-3 hidden md:table-cell"><span className={`text-[10px] sm:text-xs font-medium px-1.5 sm:px-2 py-0.5 rounded-full ${envBadge}`}>{r.environment}</span></td>
                    <td className="p-2 sm:p-3">
                      <span className="text-[10px] sm:text-xs font-medium px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full whitespace-nowrap" style={{ backgroundColor: col.bg, color: col.text }}>{r.classification}</span>
                    </td>
                    <td className="p-2 sm:p-3">
                      <div className="flex items-center gap-1 sm:gap-2">
                        <div className="w-10 sm:w-14 bg-gray-100 rounded-full h-1.5">
                          <div className="h-1.5 rounded-full" style={{ width: `${r.wasteScore * 100}%`, backgroundColor: r.wasteScore > 0.7 ? '#ef4444' : r.wasteScore > 0.3 ? '#f59e0b' : '#10b981' }} />
                        </div>
                        <span className="text-[10px] sm:text-xs text-gray-500">{(r.wasteScore * 100).toFixed(0)}%</span>
                      </div>
                    </td>
                    <td className="p-2 sm:p-3 hidden lg:table-cell">
                      <div className="flex items-center gap-1">
                        <div className={`w-2 h-2 rounded-full ${r.greenScore >= 70 ? 'bg-green-500' : r.greenScore >= 40 ? 'bg-amber-500' : 'bg-red-500'}`} />
                        <span className="text-[10px] sm:text-xs">{r.greenScore}</span>
                      </div>
                    </td>
                    <td className="p-2 sm:p-3 text-[10px] sm:text-xs">{r.carbonKgPerMonth?.toFixed(1) ?? '—'} kg</td>
                    <td className="p-2 sm:p-3 text-[10px] sm:text-xs hidden sm:table-cell">{r.cpuUtilization != null ? `${r.cpuUtilization.toFixed(1)}%` : '—'}</td>
                    <td className="p-2 sm:p-3 font-medium text-[10px] sm:text-xs">{r.monthlyCostUsd != null ? `$${r.monthlyCostUsd.toFixed(0)}` : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && <div className="p-12 text-center text-gray-400">No resources match your filters.</div>}
      </div>

      {/* ── Quick Actions ──────────────────────────────── */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5">
        <h2 className="font-semibold text-gray-900 mb-3 text-sm sm:text-base">Quick Actions</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
          <ActionCard icon={<RefreshCw size={18} />} title="Full Scan" desc="Discover all resources" color="blue" onClick={() => scanMutation.mutate()} loading={scanMutation.isPending} />
          <ActionCard icon={<Play size={18} />} title="Optimize" desc="Auto-stop zombie & idle resources" color="green" onClick={() => optimizeMutation.mutate()} loading={optimizeMutation.isPending} />
          <ActionCard icon={<Power size={18} />} title="Full Cycle" desc="Scan + optimize + report" color="purple" onClick={() => api.triggerFullCycle()} />
          <ActionCard icon={<Download size={18} />} title="Export CSV" desc="Download as CSV" color="amber" onClick={() => {
            const header = 'Name,Provider,Region,Classification,Waste%,Green,Carbon(kg),CPU%,Cost\n';
            const rows = resources.map(r => `"${r.name ?? r.externalId}",${r.provider},${r.region},${r.classification},${(r.wasteScore * 100).toFixed(0)},${r.greenScore},${r.carbonKgPerMonth?.toFixed(1) ?? ''},${r.cpuUtilization?.toFixed(1) ?? ''},${r.monthlyCostUsd?.toFixed(0) ?? ''}`).join('\n');
            const blob = new Blob([header + rows], { type: 'text/csv' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a'); a.href = url; a.download = 'resources.csv'; a.click(); URL.revokeObjectURL(url);
          }} />
        </div>
      </div>
    </div>
  );
}

function FilterSelect({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: { v: string; l: string }[] }) {
  return (
    <select value={value} onChange={e => onChange(e.target.value)}
      className="text-xs sm:text-sm border border-gray-200 rounded-lg px-2 sm:px-3 py-2 bg-white text-gray-700 outline-none focus:ring-2 focus:ring-green-300">
      {options.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
    </select>
  );
}

function ActionCard({ icon, title, desc, color, onClick, loading }: {
  icon: React.ReactNode; title: string; desc: string; color: string; onClick: () => void; loading?: boolean;
}) {
  const colorMap: Record<string, string> = {
    blue: 'bg-blue-50 border-blue-200 hover:bg-blue-100 text-blue-700',
    green: 'bg-green-50 border-green-200 hover:bg-green-100 text-green-700',
    purple: 'bg-purple-50 border-purple-200 hover:bg-purple-100 text-purple-700',
    amber: 'bg-amber-50 border-amber-200 hover:bg-amber-100 text-amber-700',
  };
  return (
    <button onClick={onClick} disabled={loading}
      className={`p-3 sm:p-4 rounded-lg border text-left transition-all ${colorMap[color] ?? colorMap.blue} disabled:opacity-50`}>
      <div className="flex items-center gap-2 mb-1">
        {loading ? <RefreshCw size={18} className="animate-spin" /> : icon}
        <span className="font-semibold text-xs sm:text-sm">{title}</span>
      </div>
      <div className="text-[10px] sm:text-xs opacity-75 truncate">{desc}</div>
    </button>
  );
}
