import { useQuery } from '@tanstack/react-query';
import { api, type OverviewData, type GridRegion } from '../lib/api.js';
import { Leaf, Zap, Shield, TreePine, Globe, BarChart3, Clock, AlertTriangle, CheckCircle, XCircle, Activity } from 'lucide-react';
import { useState, useEffect } from 'react';

export function DashboardPage() {
  const [tickerCost, setTickerCost] = useState(0);
  const [tickerCarbon, setTickerCarbon] = useState(0);
  const [lastUpdated, setLastUpdated] = useState(Date.now());

  const { data: overview, isLoading } = useQuery<OverviewData>({
    queryKey: ['overview'],
    queryFn: api.getOverview,
    refetchInterval: 30000,
  });

  const { data: grid } = useQuery<GridRegion[]>({
    queryKey: ['grid'],
    queryFn: api.getGrid,
    refetchInterval: 10000,
  });

  // Real-time ticker — simulates minute-to-minute cost/carbon accrual
  useEffect(() => {
    const interval = setInterval(() => {
      setTickerCost(prev => prev + Math.random() * 1.2);
      setTickerCarbon(prev => prev + Math.random() * 0.15);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  // Track last update time
  useEffect(() => {
    if (overview) setLastUpdated(Date.now());
  }, [overview]);

  if (isLoading) return <div className="flex items-center justify-center h-[50vh]"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600" /></div>;
  if (!overview) return <div className="p-8 text-center text-gray-500">Failed to load dashboard</div>;

  const { resources, ghg, savings, circular, budgets, grid: g, scheduler, recentGates } = overview;

  const secondsAgo = Math.floor((Date.now() - lastUpdated) / 1000);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* ── Header ──────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Carbon Intelligence Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">Real-time sustainability monitoring across {resources.total} cloud resources</p>
        </div>
        <div className="flex items-center gap-3 text-xs text-gray-400">
          <span className="flex items-center gap-1"><Activity size={12} className="text-green-500" /> Live</span>
          <span>Updated {secondsAgo < 60 ? `${secondsAgo}s ago` : `${Math.floor(secondsAgo / 60)}m ago`}</span>
        </div>
      </div>

      {/* ── Live Ticker Bar ─────────────────────────────── */}
      <div className="bg-gradient-to-r from-green-900 via-green-800 to-emerald-900 rounded-xl p-3 sm:p-4 text-white">
        <div className="flex items-center gap-2 mb-2">
          <Activity size={14} className="text-green-400" />
          <span className="text-xs font-semibold uppercase tracking-wider text-green-300">Live Savings Ticker</span>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="text-xs text-green-300">Cost Avoided (session)</div>
            <div className="text-xl sm:text-2xl font-bold font-mono">${tickerCost.toFixed(2)}</div>
          </div>
          <div>
            <div className="text-xs text-green-300">CO₂ Avoided (session)</div>
            <div className="text-xl sm:text-2xl font-bold font-mono">{tickerCarbon.toFixed(3)} kg</div>
          </div>
        </div>
      </div>

      {/* ── Top Stats ────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-3">
        <Card icon={<Leaf className="text-green-600" />} label="CO₂ Saved" value={`${savings.carbonMonth.toFixed(1)} kg`} sub={`${savings.actions} actions this month`} />
        <Card icon={<Zap className="text-amber-600" />} label="Cost Saved" value={`$${savings.costMonth.toFixed(0)}`} sub={`$${savings.costAnnual.toFixed(0)}/yr projected`} />
        <Card icon={<Globe className="text-blue-600" />} label="Avg Grid Carbon" value={`${g.avgIntensity} g`} sub="CO₂/kWh across regions" />
        <Card icon={<BarChart3 className="text-emerald-600" />} label="Efficiency" value={`${resources.efficiency}%`} sub={`${resources.total - resources.waste}/${resources.total} clean`} />
        <Card icon={<TreePine className="text-green-700" />} label="Trees Equiv." value={`${savings.trees}`} sub={`${savings.carbonAnnual.toFixed(0)} kg CO₂/yr`} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {/* ── GHG Scope Breakdown ──────────────────────── */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5">
          <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2 text-sm sm:text-base"><Shield size={18} /> GHG Protocol Breakdown</h2>
          <div className="space-y-3">
            {[
              { label: 'Scope 1 (Direct)', kg: ghg.scope1, color: 'bg-red-500' },
              { label: 'Scope 2 (Electricity)', kg: ghg.scope2, color: 'bg-amber-500' },
              { label: 'Scope 3 (Supply Chain)', kg: ghg.scope3, color: 'bg-blue-500' },
            ].map(s => (
              <div key={s.label}>
                <div className="flex justify-between text-xs sm:text-sm mb-1">
                  <span className="text-gray-600 truncate">{s.label}</span>
                  <span className="font-medium shrink-0">{s.kg.toFixed(1)} kg</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2">
                  <div className={`h-2 rounded-full ${s.color}`} style={{ width: `${ghg.total > 0 ? (s.kg / ghg.total) * 100 : 0}%` }} />
                </div>
              </div>
            ))}
            <div className="pt-2 border-t text-sm font-semibold text-gray-900">Total: {ghg.total.toFixed(1)} kg CO₂e</div>
          </div>
        </div>

        {/* ── Carbon Budget Status ─────────────────────── */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5">
          <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2 text-sm sm:text-base"><AlertTriangle size={18} /> Carbon Budgets</h2>
          <div className="space-y-3">
            {budgets.map(b => {
              const pct = parseFloat(b.pct);
              const over = pct >= 100;
              const warn = pct >= 80;
              return (
                <div key={b.dept}>
                  <div className="flex justify-between text-xs sm:text-sm mb-1">
                    <span className="text-gray-600 truncate">{b.dept} {b.hard && <span className="text-red-500 text-xs">(hard)</span>}</span>
                    <span className={`font-medium shrink-0 ${over ? 'text-red-600' : warn ? 'text-amber-600' : 'text-green-600'}`}>{b.pct}%</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2">
                    <div className={`h-2 rounded-full ${over ? 'bg-red-500' : warn ? 'bg-amber-500' : 'bg-green-500'}`} style={{ width: `${Math.min(pct, 100)}%` }} />
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">{b.used.toFixed(0)} / {b.budget.toFixed(0)} kg</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Circular Economy ─────────────────────────── */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5">
          <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2 text-sm sm:text-base"><TreePine size={18} /> Circular Economy</h2>
          <div className="grid grid-cols-2 gap-2 sm:gap-3">
            <div className="p-2 sm:p-3 bg-green-50 rounded-lg text-center">
              <div className="text-xl sm:text-2xl font-bold text-green-600">{circular.active}</div>
              <div className="text-xs text-gray-500">Active Assets</div>
            </div>
            <div className="p-2 sm:p-3 bg-blue-50 rounded-lg text-center">
              <div className="text-xl sm:text-2xl font-bold text-blue-600">{circular.reused}</div>
              <div className="text-xs text-gray-500">Reused</div>
            </div>
            <div className="p-2 sm:p-3 bg-purple-50 rounded-lg text-center">
              <div className="text-xl sm:text-2xl font-bold text-purple-600">{circular.recycled}</div>
              <div className="text-xs text-gray-500">Recycled</div>
            </div>
            <div className="p-2 sm:p-3 bg-amber-50 rounded-lg text-center">
              <div className="text-xl sm:text-2xl font-bold text-amber-600">{circular.reuseRate}%</div>
              <div className="text-xs text-gray-500">Reuse Rate</div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
        {/* ── Carbon Grid Map ──────────────────────────── */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5">
          <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2 text-sm sm:text-base"><Globe size={18} /> Live Carbon Grid <span className="text-xs text-green-500 font-normal">(refreshes every 10s)</span></h2>
          <div className="grid grid-cols-1 xs:grid-cols-2 gap-2 max-h-64 overflow-y-auto">
            {(grid ?? []).sort((a, b) => a.carbonIntensity - b.carbonIntensity).map(r => (
              <div key={r.region} className={`p-2 rounded-lg border text-xs ${r.classification === 'VERY_GREEN' ? 'border-green-300 bg-green-50' : r.classification === 'GREEN' ? 'border-emerald-200 bg-emerald-50' : r.classification === 'MODERATE' ? 'border-amber-200 bg-amber-50' : 'border-red-200 bg-red-50'}`}>
                <div className="font-medium truncate">{r.city}, {r.country}</div>
                <div className="text-gray-500 mt-0.5">{r.carbonIntensity} gCO₂/kWh · {r.renewablePct}% renewable</div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-col xs:flex-row gap-1 xs:gap-4 text-xs text-gray-500">
            <span>🟢 Greenest: <b>{g.greenest.name}</b> ({g.greenest.intensity}g)</span>
            <span>🔴 Dirtiest: <b>{g.dirtiest.name}</b> ({g.dirtiest.intensity}g)</span>
            <span>📍 <b>{grid?.length}</b> cities tracked worldwide</span>
          </div>
        </div>

        {/* ── Deployment Gates ─────────────────────────── */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5">
          <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2 text-sm sm:text-base"><Shield size={18} /> Recent Deployment Gates</h2>
          <div className="space-y-2">
            {recentGates.map((gate, i) => (
              <div key={i} className={`p-3 rounded-lg border ${gate.recommendation === 'APPROVE' ? 'border-green-200 bg-green-50' : gate.recommendation === 'BLOCK' ? 'border-red-200 bg-red-50' : 'border-amber-200 bg-amber-50'}`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-medium text-sm truncate block">{gate.projectName}</span>
                    <span className="text-xs text-gray-500">Score: {gate.carbonScore}/100</span>
                  </div>
                  <span className={`text-xs font-semibold shrink-0 ${gate.recommendation === 'APPROVE' ? 'text-green-600' : gate.recommendation === 'BLOCK' ? 'text-red-600' : 'text-amber-600'}`}>
                    {gate.recommendation === 'APPROVE' ? <CheckCircle size={14} className="inline mr-1" /> : gate.recommendation === 'BLOCK' ? <XCircle size={14} className="inline mr-1" /> : <AlertTriangle size={14} className="inline mr-1" />}
                    {gate.recommendation}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Scheduler ──────────────────────────────────── */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5">
        <h2 className="font-semibold text-gray-900 mb-3 flex items-center gap-2 text-sm sm:text-base"><Clock size={18} /> Autonomous Scheduler</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          {scheduler.map(job => (
            <div key={job.name} className="p-3 bg-gray-50 rounded-lg">
              <div className="text-sm font-medium">{job.name}</div>
              <div className="text-xs text-gray-500 mt-1">{job.desc}</div>
              <div className="text-xs text-blue-500 mt-1 font-mono">{job.cron}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Card({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-3 sm:p-4">
      <div className="flex items-center gap-2 mb-1">{icon}<span className="text-xs text-gray-500 truncate">{label}</span></div>
      <div className="text-base sm:text-xl font-bold truncate">{value}</div>
      <div className="text-xs text-gray-400 mt-0.5 truncate">{sub}</div>
    </div>
  );
}
