import { api, payload } from "../api/client";
import useLiveResource from "../api/useLiveResource";
import StatusBadge from "../components/StatusBadge";

const severities = ["low", "medium", "high", "critical"];

function duration(ms) {
  if (!ms) return "—";
  const minutes = Math.round(ms / 60000);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (hours < 24) return `${hours}h ${remainder}m`;
  return `${Math.floor(hours / 24)}d ${hours % 24}h`;
}

export default function Dashboard() {
  const { data, loading, error, refresh } = useLiveResource(async () => payload(await api("/api/dashboard")), []);
  const counts = severities.map((severity) => ({
    severity,
    count: data?.openBySeverity?.find((item) => item.severity === severity)?.count || 0
  }));
  const openCount = counts.reduce((sum, item) => sum + item.count, 0);
  const max = Math.max(1, ...counts.map((item) => item.count));

  if (loading && !data) return <div className="py-16 text-center text-sm text-slate-500">Loading dashboard...</div>;
  if (error && !data) return <div className="rounded-2xl border border-red-200 bg-white p-8 text-center"><p role="alert" className="text-sm text-red-700">{error}</p><button onClick={refresh} className="mt-3 text-sm font-semibold text-indigo-600">Try again</button></div>;
  return (
    <section>
      <div className="mb-7"><p className="text-sm font-medium text-indigo-600">Overview</p><h1 className="mt-1 text-2xl font-bold tracking-tight">Dashboard</h1><p className="mt-1 text-sm text-slate-500">A live snapshot of your service reliability.</p></div>
      {error && <p className="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">Refresh failed: {error}</p>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm font-medium text-slate-500">Uptime</p><p className="mt-3 text-3xl font-bold tracking-tight">{Number(data?.uptimePct ?? 100).toFixed(2)}<span className="ml-1 text-lg text-slate-400">%</span></p><p className="mt-2 text-xs text-slate-500">Based on recent health checks</p></article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm font-medium text-slate-500">Open incidents</p><p className="mt-3 text-3xl font-bold tracking-tight">{openCount}</p><p className="mt-2 text-xs text-slate-500">Across open and investigating issues</p></article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm font-medium text-slate-500">Mean time to resolve</p><p className="mt-3 text-3xl font-bold tracking-tight">{duration(data?.mttrMs)}</p><p className="mt-2 text-xs text-slate-500">Average for resolved incidents</p></article>
      </div>
      <article className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold">Open incidents by severity</h2><p className="mt-1 text-sm text-slate-500">Incident distribution across all monitored services.</p></div><span className="text-sm text-slate-500">{openCount} total</span></div>
        {!openCount ? <div className="mt-8 rounded-xl bg-emerald-50 px-4 py-6 text-center"><StatusBadge value="resolved" /><p className="mt-2 text-sm font-medium text-emerald-800">No open incidents</p></div> : (
          <div className="mt-6">
            <svg viewBox="0 0 600 200" role="img" aria-label="Open incidents by severity" className="h-52 w-full overflow-visible">
              <line x1="42" y1="165" x2="590" y2="165" stroke="#e2e8f0" />
              {counts.map((item, index) => {
                const x = 80 + index * 130;
                const height = (item.count / max) * 120;
                const color = item.severity === "critical" ? "#dc2626" : item.severity === "high" ? "#f97316" : item.severity === "medium" ? "#f59e0b" : "#64748b";
                return <g key={item.severity}>
                  <rect x={x} y={165 - height} width="64" height={height} rx="8" fill={color} />
                  <text x={x + 32} y={154 - height} textAnchor="middle" fill="#334155" fontSize="12" fontWeight="600">{item.count}</text>
                  <text x={x + 32} y="188" textAnchor="middle" fill="#64748b" fontSize="11">{item.severity}</text>
                </g>;
              })}
            </svg>
          </div>
        )}
      </article>
    </section>
  );
}
