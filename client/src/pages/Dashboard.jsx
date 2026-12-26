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
  if (error && !data) return <div className="rounded-xl border border-rose-200/80 bg-white p-8 text-center shadow-sm"><p role="alert" className="text-sm text-rose-700">{error}</p><button onClick={refresh} className="mt-3 rounded-lg px-3 py-2 text-sm font-semibold text-indigo-600 transition-colors hover:bg-indigo-50">Try again</button></div>;
  return (
    <section>
      <div className="mb-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-indigo-600">Overview</p>
        <h1 className="mt-1.5 text-[26px] font-semibold tracking-tight text-slate-900">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">A live snapshot of your service reliability.</p>
      </div>
      {error && <p className="mb-5 rounded-lg border border-amber-200/80 bg-amber-50/80 px-4 py-3 text-sm text-amber-800">Refresh failed: {error}</p>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <article className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between">
            <div><p className="text-[13px] font-medium text-slate-500">Overall uptime</p><p className="mt-5 text-[32px] font-semibold leading-none tracking-tight text-slate-900 tabular-nums">{Number(data?.uptimePct ?? 100).toFixed(2)}<span className="ml-1 text-xl font-medium text-slate-400">%</span></p></div>
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><path d="M4 13h4l2-6 4 11 2-5h4" /></svg>
            </span>
          </div>
          <p className="mt-3 text-xs text-slate-500">Across recent health checks</p>
        </article>
        <article className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between">
            <div><p className="text-[13px] font-medium text-slate-500">Open incidents</p><p className="mt-5 text-[32px] font-semibold leading-none tracking-tight text-slate-900 tabular-nums">{openCount}</p></div>
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-rose-50 text-rose-600">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><path d="M12 3.5 21 20H3L12 3.5Z" /><path d="M12 9v4M12 17h.01" /></svg>
            </span>
          </div>
          <p className="mt-3 text-xs text-slate-500">Open and investigating</p>
        </article>
        <article className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between">
            <div><p className="text-[13px] font-medium text-slate-500">Mean time to resolve</p><p className="mt-5 text-[32px] font-semibold leading-none tracking-tight text-slate-900 tabular-nums">{duration(data?.mttrMs)}</p></div>
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3 2" /></svg>
            </span>
          </div>
          <p className="mt-3 text-xs text-slate-500">Average across resolved incidents</p>
        </article>
      </div>
      <article className="mt-5 rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h2 className="text-[15px] font-semibold tracking-tight text-slate-900">Open incidents by severity</h2><p className="mt-1 text-[13px] text-slate-500">Active incidents across your monitored services.</p></div>
          <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600"><span className="tabular-nums">{openCount}</span> total</span>
        </div>
        {!openCount ? <div className="mt-6 rounded-lg border border-emerald-100 bg-emerald-50/60 px-4 py-5 text-center"><StatusBadge value="resolved" /><p className="mt-2 text-sm font-medium text-emerald-800">No open incidents</p></div> : (
          <div className="mt-7 space-y-5">
            {counts.map((item) => {
              const width = item.count ? Math.max(5, (item.count / max) * 100) : 0;
              const colors = {
                critical: "bg-rose-500",
                high: "bg-orange-500",
                medium: "bg-amber-400",
                low: "bg-slate-400"
              };
              return <div key={item.severity} className="grid grid-cols-[92px_minmax(0,1fr)_32px] items-center gap-3 sm:grid-cols-[108px_minmax(0,1fr)_36px] sm:gap-4">
                <span className="text-[13px] font-medium capitalize text-slate-600">{item.severity}</span>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full transition-[width] duration-500 ${colors[item.severity]}`} style={{ width: `${width}%` }} /></div>
                <span className="text-right text-sm font-semibold text-slate-800 tabular-nums">{item.count}</span>
              </div>;
            })}
          </div>
        )}
      </article>
    </section>
  );
}
