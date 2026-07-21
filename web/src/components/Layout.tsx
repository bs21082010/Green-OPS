import { Outlet, Link, useLocation } from 'react-router-dom';
import { Shield, Activity, Leaf, BarChart3, RefreshCw, X, Menu } from 'lucide-react';
import { useState, createContext, useContext } from 'react';
import { api } from '../lib/api.js';
import { useNotifications, type Notification } from '../hooks/useWebSocket.js';

type NotificationCtx = { add: (event: string, data: Record<string, unknown>) => void };
export const NotifyContext = createContext<NotificationCtx>({ add: () => {} });

export function useNotify() { return useContext(NotifyContext); }

const navItems = [
  { path: '/', label: 'Dashboard', icon: Activity },
  { path: '/resources', label: 'Resources', icon: BarChart3 },
  { path: '/reports', label: 'Reports', icon: Leaf },
  { path: '/guardrails', label: 'Guardrails', icon: Shield },
];

export function Layout() {
  const location = useLocation();
  const [cycling, setCycling] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { notifications, addNotification, dismiss } = useNotifications();

  const triggerFullCycle = async () => {
    setCycling(true);
    addNotification('cycle:start', { message: 'Full autonomous cycle initiated' });
    try {
      const result = await api.triggerFullCycle();
      addNotification('cycle:complete', result as Record<string, unknown>);
    } catch (err) {
      addNotification('error', { message: String(err) });
    } finally {
      setCycling(false);
    }
  };

  return (
    <NotifyContext.Provider value={{ add: addNotification }}>
      <div className="min-h-screen flex bg-gray-50">
        {/* Mobile overlay */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-20 bg-black/50 lg:hidden" onClick={() => setSidebarOpen(false)} />
        )}

        {/* Sidebar */}
        <aside className={`fixed lg:sticky top-0 z-30 h-full w-60 bg-gray-900 text-white flex flex-col transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
          <div className="p-5 border-b border-gray-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-gradient-to-br from-green-400 to-emerald-600 rounded-lg flex items-center justify-center text-lg font-bold shrink-0">G</div>
              <div>
                <h1 className="font-bold text-sm leading-tight">Green-Ops Engine</h1>
                <p className="text-[10px] text-gray-500 uppercase tracking-wider hidden xs:block">Zero-Touch Cloud Sustainability</p>
              </div>
            </div>
            <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-gray-400 hover:text-white p-1">
              <X size={20} />
            </button>
          </div>

          <nav className="flex-1 p-3 space-y-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.path;
              return (
                <Link key={item.path} to={item.path} onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${
                    active ? 'bg-green-600/20 text-green-400 font-semibold shadow-sm shadow-green-900/30' : 'text-gray-400 hover:text-white hover:bg-gray-800/80'
                  }`}>
                  <Icon size={16} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="p-3 border-t border-gray-800 space-y-2">
            <button onClick={triggerFullCycle} disabled={cycling}
              className="w-full flex items-center justify-center gap-2 px-3 py-2.5 bg-green-600 hover:bg-green-500 disabled:bg-gray-700 rounded-lg text-sm font-semibold transition-colors shadow-lg shadow-green-900/30">
              <RefreshCw size={14} className={cycling ? 'animate-spin' : ''} />
              {cycling ? 'Running...' : 'Run Full Cycle'}
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0">
          {/* Mobile header */}
          <div className="sticky top-0 z-10 bg-white border-b border-gray-200 px-4 py-3 flex items-center gap-3 lg:hidden">
            <button onClick={() => setSidebarOpen(true)} className="text-gray-600 hover:text-gray-900 p-1">
              <Menu size={22} />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 bg-gradient-to-br from-green-400 to-emerald-600 rounded-lg flex items-center justify-center text-xs font-bold text-white shrink-0">G</div>
              <span className="font-bold text-sm">Green-Ops Engine</span>
            </div>
          </div>
          <div className="p-3 sm:p-4 md:p-6">
            <Outlet />
          </div>
        </main>

        {/* Toast Notifications */}
        <div className="fixed top-4 right-4 z-50 space-y-2 w-72 sm:w-80 max-w-[calc(100vw-2rem)]">
          {notifications.map((n) => (
            <Toast key={n.id} notification={n} onDismiss={() => dismiss(n.id)} />
          ))}
        </div>
      </div>
    </NotifyContext.Provider>
  );
}

function Toast({ notification: n, onDismiss }: { notification: Notification; onDismiss: () => void }) {
  const colors = {
    info: 'border-blue-400 bg-blue-50',
    success: 'border-green-400 bg-green-50',
    warning: 'border-amber-400 bg-amber-50',
    error: 'border-red-400 bg-red-50',
  };
  const icons = { info: 'ℹ️', success: '✅', warning: '⚠️', error: '❌' };

  return (
    <div className={`${colors[n.type]} border-l-4 rounded-r-lg p-3 shadow-lg animate-slide-in flex gap-3 items-start`}>
      <span className="text-lg shrink-0">{icons[n.type]}</span>
      <div className="flex-1 min-w-0">
        <div className="font-semibold text-sm text-gray-900 truncate">{n.title}</div>
        <div className="text-xs text-gray-600 mt-0.5 truncate">{n.message}</div>
      </div>
      <button onClick={onDismiss} className="text-gray-400 hover:text-gray-600 shrink-0"><X size={14} /></button>
    </div>
  );
}
