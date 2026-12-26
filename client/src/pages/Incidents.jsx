import { Link } from "react-router-dom";
import { api, payload } from "../api/client";
import useLiveResource from "../api/useLiveResource";
import StatusBadge from "../components/StatusBadge";
import { useToast } from "../context/ToastContext";

const columns = [
  { status: "open", title: "Open", next: ["investigating", "resolved"] },
  { status: "investigating", title: "Investigating", next: ["resolved"] },
  { status: "resolved", title: "Resolved", next: ["open"] }
];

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

  if (loading && !incidents) return <div className="py-16 text-center text-sm text-slate-500">Loading incidents...</div>;
  if (error && !incidents) return <div className="rounded-2xl border border-red-200 bg-white p-8 text-center"><p role="alert" className="text-sm text-red-700">{error}</p><button onClick={refresh} className="mt-3 text-sm font-semibold text-indigo-600">Try again</button></div>;
  return (
    <section>
      <div className="mb-7"><p className="text-sm font-medium text-indigo-600">Response</p><h1 className="mt-1 text-2xl font-bold tracking-tight">Incidents</h1><p className="mt-1 text-sm text-slate-500">Track investigation and recovery across your services.</p></div>
      {error && <p className="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">Refresh failed: {error}</p>}
      <div className="grid items-start gap-4 md:grid-cols-3">
        {columns.map((column) => {
          const records = (incidents || []).filter((incident) => incident.status === column.status);
          return <div key={column.status} className="rounded-2xl border border-slate-200 bg-slate-100/70 p-3">
            <div className="flex items-center justify-between px-1 py-2"><h2 className="font-semibold">{column.title}</h2><span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-slate-500">{records.length}</span></div>
            <div className="space-y-3">
              {records.map((incident) => <article key={incident._id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2"><StatusBadge value={incident.severity} /><span className="text-xs text-slate-500">{incident.openedAt ? new Date(incident.openedAt).toLocaleString() : ""}</span></div>
                <Link to={`/incidents/${incident._id}`} className="mt-3 block font-semibold hover:text-indigo-600">{incident.service?.name || "Service incident"}</Link>
                <p className="mt-1 text-xs text-slate-500">Incident #{String(incident._id).slice(-6)}</p>
                <div className="mt-4 flex flex-wrap gap-2">{column.next.map((status) => <button key={status} onClick={() => setStatus(incident, status)} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium capitalize text-slate-700 hover:border-indigo-300 hover:text-indigo-700">{status === "open" ? "Reopen" : `Mark ${status}`}</button>)}</div>
              </article>)}
              {!records.length && <p className="rounded-xl border border-dashed border-slate-300 bg-white/70 px-4 py-7 text-center text-sm text-slate-500">{incidents?.length ? "No incidents in this column" : "No incidents yet"}</p>}
            </div>
          </div>;
        })}
      </div>
    </section>
  );
}
