import { useParams } from "react-router-dom";
import { api, payload } from "../api/client";
import useLiveResource from "../api/useLiveResource";
import StatusBadge from "../components/StatusBadge";

export default function StatusPage() {
  const { slug } = useParams();
  const { data, loading, error, refresh } = useLiveResource(async () => payload(await api(`/api/status/${encodeURIComponent(slug)}`)), [slug]);

  if (loading && !data) return <main className="grid min-h-screen place-items-center bg-slate-50 p-5 text-sm text-slate-500">Loading public status...</main>;
  if (error && !data) return <main className="grid min-h-screen place-items-center bg-slate-50 p-5"><div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm"><h1 className="text-xl font-bold">Status page unavailable</h1><p role="alert" className="mt-2 text-sm text-slate-500">{error}</p><button onClick={refresh} className="mt-4 text-sm font-semibold text-indigo-600">Try again</button></div></main>;
  if (!data) return null;
  const checks = (data.recentChecks || []).slice(-30);
  const incidents = data.incidents || [];
  const up = data.status === "up";
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900 sm:px-6 sm:py-16">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex items-center justify-between"><span className="text-sm font-bold tracking-tight text-slate-800">PulseOps</span><span className="text-xs text-slate-500">Public status</span></div>
        {error && <p className="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">Live refresh failed: {error}</p>}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <p className="text-sm font-medium text-slate-500">Service status</p>
          <div className="mt-3 flex flex-wrap items-center gap-3"><h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{data.name}</h1><StatusBadge value={data.status} /></div>
          <div className={`mt-7 flex items-center gap-3 rounded-xl px-4 py-4 ${up ? "bg-emerald-50 text-emerald-800" : data.status === "unknown" ? "bg-slate-100 text-slate-700" : "bg-red-50 text-red-800"}`}>
            <span className={`h-3 w-3 rounded-full ${up ? "bg-emerald-500" : data.status === "unknown" ? "bg-slate-400" : "bg-red-500"}`} />
            <div><p className="font-semibold">{up ? "All systems operational" : data.status === "unknown" ? "Waiting for first health check" : "Service disruption detected"}</p><p className="mt-0.5 text-xs opacity-75">Uptime {Number(data.uptimePct ?? 100).toFixed(2)}%</p></div>
          </div>
          <div className="mt-8"><div className="flex items-center justify-between"><h2 className="text-sm font-semibold">Recent uptime</h2><span className="text-xs text-slate-500">Last {checks.length} checks</span></div>
            {checks.length ? <div className="mt-3 flex h-10 gap-1.5" role="img" aria-label="Recent health checks">
              {checks.map((check, index) => <span key={`${check.checkedAt}-${index}`} title={`${check.ok ? "Up" : "Down"} · ${check.checkedAt ? new Date(check.checkedAt).toLocaleString() : ""}`} className={`min-w-1 flex-1 rounded-full ${check.ok ? "bg-emerald-500" : "bg-red-500"}`} />)}
            </div> : <p className="mt-3 rounded-lg bg-slate-50 px-4 py-5 text-center text-sm text-slate-500">No health checks recorded yet.</p>}
            <div className="mt-2 flex justify-between text-xs text-slate-400"><span>Oldest</span><span>Most recent</span></div>
          </div>
          <div className="mt-8 border-t border-slate-100 pt-6"><div className="flex items-center justify-between"><h2 className="font-semibold">Recent incidents</h2><span className="text-xs text-slate-500">Last 10</span></div>
            {!incidents.length ? <p className="mt-4 rounded-lg bg-slate-50 px-4 py-5 text-center text-sm text-slate-500">No recent incidents.</p> : <ul className="mt-3 divide-y divide-slate-100">{incidents.map((incident) => <li key={incident._id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div><p className="text-sm font-medium">Incident · {new Date(incident.openedAt).toLocaleString()}</p>{incident.resolvedAt && <p className="mt-1 text-xs text-slate-500">Resolved {new Date(incident.resolvedAt).toLocaleString()}</p>}</div><div className="flex gap-2"><StatusBadge value={incident.severity} /><StatusBadge value={incident.status} /></div></li>)}</ul>}
          </div>
        </section>
        <p className="mt-5 text-center text-xs text-slate-400">Status updates automatically every 15 seconds.</p>
      </div>
    </main>
  );
}
