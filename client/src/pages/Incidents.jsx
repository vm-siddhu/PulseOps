import { Link } from "react-router-dom";
import { api, payload } from "../api/client";
import useLiveResource from "../api/useLiveResource";
import StatusBadge from "../components/StatusBadge";
import { useToast } from "../context/ToastContext";

const columns = [
  { status: "open", title: "Open", next: ["investigating", "resolved"], dot: "bg-rose-500", count: "bg-rose-50 text-rose-700 ring-rose-200/80" },
  { status: "investigating", title: "Investigating", next: ["resolved"], dot: "bg-amber-500", count: "bg-amber-50 text-amber-700 ring-amber-200/80" },
  { status: "resolved", title: "Resolved", next: ["open"], dot: "bg-emerald-500", count: "bg-emerald-50 text-emerald-700 ring-emerald-200/80" }
];

const severityAccent = {
  critical: "border-l-rose-500",
  high: "border-l-orange-500",
  medium: "border-l-amber-400",
  low: "border-l-slate-400"
};

export default function Incidents() {
  const { data: incidents, loading, error, refresh } = useLiveResource(async () => payload(await api("/api/incidents")) || [], []);
  const notify = useToast();
  const setStatus = async (incident, status) => {
    try {
      await api(`/api/incidents/${incident._id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
      notify(`Incident moved to ${status}`);
      await refresh();
    } catch (err) { notify(err.message, "error"); }
  };

  if (loading && !incidents) return <div className="rounded-xl border border-slate-200/80 bg-white py-16 text-center text-sm text-slate-500 shadow-sm">Loading incidents...</div>;
  if (error && !incidents) return <div className="rounded-xl border border-rose-200/80 bg-white p-8 text-center shadow-sm"><p role="alert" className="text-sm text-rose-700">{error}</p><button onClick={refresh} className="mt-3 rounded-lg px-3 py-2 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50">Try again</button></div>;
  return (
    <section>
      <div className="mb-7"><p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-indigo-600">Response</p><h1 className="mt-1.5 text-[26px] font-semibold tracking-tight text-slate-900">Incidents</h1><p className="mt-1 text-sm text-slate-500">Track investigation and recovery across your services.</p></div>
      {error && <p className="mb-4 rounded-lg border border-amber-200/80 bg-amber-50/80 px-4 py-3 text-sm text-amber-800">Refresh failed: {error}</p>}
      <div className="grid items-start gap-4 md:grid-cols-3">
        {columns.map((column) => {
          const records = (incidents || []).filter((incident) => incident.status === column.status);
          return <div key={column.status} className="rounded-2xl border border-slate-200/70 bg-slate-100/70 p-3.5">
            <div className="flex items-center justify-between px-1 pb-3 pt-1"><h2 className="flex items-center gap-2 text-[13px] font-semibold text-slate-800"><span className={`h-2 w-2 rounded-full ${column.dot}`} />{column.title}</h2><span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset tabular-nums ${column.count}`}>{records.length}</span></div>
            <div className="space-y-3">
              {records.map((incident) => <article key={incident._id} className={`rounded-xl border border-slate-200/80 border-l-4 bg-white p-4 shadow-sm shadow-slate-900/[0.025] transition hover:-translate-y-0.5 hover:shadow-md ${severityAccent[incident.severity] || "border-l-slate-300"}`}>
                <div className="flex flex-wrap items-center justify-between gap-2"><StatusBadge value={incident.severity} /><span className="text-[10px] text-slate-500 tabular-nums">{incident.openedAt ? new Date(incident.openedAt).toLocaleString() : ""}</span></div>
                <Link to={`/incidents/${incident._id}`} className="mt-3 block text-[13px] font-semibold tracking-tight text-slate-900 transition hover:text-indigo-700">{incident.service?.name || "Service incident"}</Link>
                <p className="mt-1 text-[10px] font-medium tracking-wide text-slate-400">INCIDENT #{String(incident._id).slice(-6).toUpperCase()}</p>
                <div className="mt-4 flex flex-wrap gap-2">{column.next.map((status) => <button key={status} onClick={() => setStatus(incident, status)} className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold capitalize transition ${status === "resolved" ? "bg-indigo-600 text-white shadow-sm shadow-indigo-600/15 hover:bg-indigo-700" : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"}`}>{status === "open" ? "Reopen" : status === "investigating" ? "Investigate" : "Resolve"}</button>)}</div>
              </article>)}
              {!records.length && <p className="rounded-xl border border-dashed border-slate-300/80 bg-white/60 px-4 py-7 text-center text-xs text-slate-500">{incidents?.length ? "No incidents in this column" : "No incidents yet"}</p>}
            </div>
          </div>;
        })}
      </div>
    </section>
  );
}
