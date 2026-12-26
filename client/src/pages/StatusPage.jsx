import { useParams } from "react-router-dom";
import { api, payload } from "../api/client";
import useLiveResource from "../api/useLiveResource";
import StatusBadge from "../components/StatusBadge";

export default function StatusPage() {
  const { slug } = useParams();
  const { data, loading, error, refresh } = useLiveResource(async () => payload(await api(`/api/status/${encodeURIComponent(slug)}`)), [slug]);

  if (loading && !data) return <main className="grid min-h-screen place-items-center bg-slate-50/80 p-5 text-sm text-slate-500">Loading public status...</main>;
  if (error && !data) return <main className="grid min-h-screen place-items-center bg-slate-50/80 p-5"><div className="w-full max-w-lg rounded-xl border border-slate-200/80 bg-white p-8 text-center shadow-sm"><h1 className="text-xl font-semibold tracking-tight text-slate-900">Status page unavailable</h1><p role="alert" className="mt-2 text-sm text-slate-500">{error}</p><button onClick={refresh} className="mt-4 rounded-lg px-3 py-2 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50">Try again</button></div></main>;
  if (!data) return null;
  const checks = (data.recentChecks || []).slice(-30);
  const incidents = data.incidents || [];
  const up = data.status === "up";
  return (
    <main className="min-h-screen bg-slate-50/80 px-4 py-8 text-slate-900 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <header className="mb-8 flex items-center justify-between">
          <span className="flex items-center gap-2.5 text-sm font-semibold tracking-tight text-slate-800">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-slate-950 text-white shadow-sm"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-4 w-4"><path d="M3 12h4l2.2-5.5L13 18l2.2-6H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
            PulseOps
          </span>
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-medium text-slate-500">Public status</span>
        </header>
        {error && <p className="mb-4 rounded-lg border border-amber-200/80 bg-amber-50/80 px-4 py-3 text-sm text-amber-800">Live refresh failed: {error}</p>}
        <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-6 sm:px-8 sm:py-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">Service status</p><h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900 sm:text-[28px]">{data.name}</h1></div>
              <StatusBadge value={data.status} />
            </div>
          </div>
          <div className={`m-5 flex items-center gap-4 rounded-xl border px-5 py-5 sm:m-7 sm:px-6 ${up ? "border-emerald-200/80 bg-emerald-50/70 text-emerald-950" : data.status === "unknown" ? "border-slate-200 bg-slate-50 text-slate-800" : "border-rose-200/80 bg-rose-50/70 text-rose-950"}`}>
            <span className="relative grid h-11 w-11 shrink-0 place-items-center">
              <span className={`absolute inset-0 rounded-full ${up ? "animate-ping bg-emerald-400/20" : data.status === "unknown" ? "bg-slate-300/20" : "animate-ping bg-rose-400/20"}`} />
              <span className={`relative h-4 w-4 rounded-full ring-4 ${up ? "bg-emerald-500 ring-emerald-500/15" : data.status === "unknown" ? "bg-slate-400 ring-slate-400/15" : "bg-rose-500 ring-rose-500/15"}`} />
            </span>
            <div className="min-w-0 flex-1"><p className="text-base font-semibold tracking-tight sm:text-lg">{up ? "All systems operational" : data.status === "unknown" ? "Waiting for first health check" : "Service disruption detected"}</p><p className="mt-1 text-xs text-current/70">Uptime is <span className="font-semibold tabular-nums">{Number(data.uptimePct ?? 100).toFixed(2)}%</span></p></div>
          </div>
          <div className="px-5 pb-6 sm:px-8 sm:pb-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div><h2 className="text-[13px] font-semibold tracking-tight text-slate-900">Uptime history</h2><p className="mt-1 text-xs text-slate-500">Health checks over the last 30 intervals</p></div>
              <p className="text-lg font-semibold tracking-tight text-slate-900 tabular-nums">{Number(data.uptimePct ?? 100).toFixed(2)}<span className="ml-0.5 text-sm font-medium text-slate-400">%</span></p>
            </div>
            {checks.length ? <div className="mt-4 flex h-14 items-stretch gap-1.5 sm:gap-2" role="img" aria-label="Recent health checks">
              {checks.map((check, index) => <span key={`${check.checkedAt}-${index}`} title={`${check.ok ? "Up" : "Down"} · ${check.checkedAt ? new Date(check.checkedAt).toLocaleString() : ""}`} className={`min-w-1 flex-1 rounded-md transition-all duration-150 hover:scale-y-110 hover:brightness-95 ${check.ok ? "bg-emerald-500" : "bg-rose-500"}`} />)}
            </div> : <p className="mt-4 rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-4 py-5 text-center text-sm text-slate-500">No health checks recorded yet.</p>}
            <div className="mt-2 flex justify-between text-[10px] font-medium text-slate-400"><span>30 checks ago</span><span>Now</span></div>
          </div>
        </section>
        <section className="mt-5 rounded-xl border border-slate-200/80 bg-white px-5 py-5 shadow-sm sm:px-7">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4"><div><h2 className="text-[14px] font-semibold tracking-tight text-slate-900">Recent incidents</h2><p className="mt-1 text-xs text-slate-500">Latest service disruptions and recoveries</p></div><span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-medium text-slate-500">Last 10</span></div>
          {!incidents.length ? <p className="mt-4 rounded-lg bg-slate-50/80 px-4 py-6 text-center text-sm text-slate-500">No recent incidents.</p> : <ul className="divide-y divide-slate-100">{incidents.map((incident) => <li key={incident._id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div className="flex items-start gap-3"><span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${incident.status === "resolved" ? "bg-emerald-500" : "bg-rose-500"}`} /><div><p className="text-[13px] font-medium text-slate-800">Incident opened <span className="ml-1 text-[11px] font-normal text-slate-500 tabular-nums">{new Date(incident.openedAt).toLocaleString()}</span></p>{incident.resolvedAt && <p className="mt-1 text-[11px] text-slate-500">Resolved <span className="tabular-nums">{new Date(incident.resolvedAt).toLocaleString()}</span></p>}</div></div><div className="flex gap-2"><StatusBadge value={incident.severity} /><StatusBadge value={incident.status} /></div></li>)}</ul>}
        </section>
        <p className="mt-5 text-center text-[11px] text-slate-400">Status updates automatically every 15 seconds.</p>
      </div>
    </main>
  );
}
