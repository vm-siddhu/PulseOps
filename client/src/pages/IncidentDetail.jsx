import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, payload } from "../api/client";
import useLiveResource from "../api/useLiveResource";
import StatusBadge from "../components/StatusBadge";
import { useToast } from "../context/ToastContext";

const transitions = { open: ["investigating", "resolved"], investigating: ["resolved"], resolved: ["open"] };

export default function IncidentDetail() {
  const { id } = useParams();
  const { data: incident, loading, error, refresh } = useLiveResource(async () => payload(await api(`/api/incidents/${id}`)), [id]);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const notify = useToast();
  const move = async (status) => {
    try {
      await api(`/api/incidents/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
      notify(`Incident moved to ${status}`);
      await refresh();
    } catch (err) { notify(err.message, "error"); }
  };
  const addNote = async (event) => {
    event.preventDefault();
    setSaving(true);
    setActionError("");
    try {
      await api(`/api/incidents/${id}/notes`, { method: "POST", body: JSON.stringify({ note }) });
      setNote("");
      notify("Note added");
      await refresh();
    } catch (err) { setActionError(err.message); notify(err.message, "error"); }
    finally { setSaving(false); }
  };

  if (loading && !incident) return <div className="py-16 text-center text-sm text-slate-500">Loading incident...</div>;
  if (error && !incident) return <div className="rounded-2xl border border-red-200 bg-white p-8 text-center"><p role="alert" className="text-sm text-red-700">{error}</p><Link to="/incidents" className="mt-3 inline-block text-sm font-semibold text-indigo-600">Back to incidents</Link></div>;
  if (!incident) return null;
  const timeline = [...(incident.timeline || [])].sort((a, b) => new Date(a.at) - new Date(b.at));
  return (
    <section className="mx-auto max-w-4xl">
      <Link to="/incidents" className="text-sm font-medium text-indigo-600 hover:text-indigo-800">← All incidents</Link>
      <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div><p className="text-sm text-slate-500">Incident #{String(incident._id).slice(-6)}</p><h1 className="mt-1 text-2xl font-bold">{incident.service?.name || "Service incident"}</h1><p className="mt-2 text-sm text-slate-500">Opened {new Date(incident.openedAt).toLocaleString()}</p></div>
          <div className="flex gap-2"><StatusBadge value={incident.status} /><StatusBadge value={incident.severity} /></div>
        </div>
        <div className="mt-6 grid gap-4 border-y border-slate-100 py-5 text-sm sm:grid-cols-2"><div><div className="text-xs uppercase tracking-wide text-slate-400">Service</div><div className="mt-1 font-medium">{incident.service?.name || "—"}</div></div><div><div className="text-xs uppercase tracking-wide text-slate-400">Resolved</div><div className="mt-1 font-medium">{incident.resolvedAt ? new Date(incident.resolvedAt).toLocaleString() : "Not resolved"}</div></div></div>
        <div className="mt-5 flex flex-wrap gap-2">{transitions[incident.status]?.map((status) => <button key={status} onClick={() => move(status)} className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold capitalize text-white hover:bg-indigo-700">{status === "open" ? "Reopen incident" : `Mark ${status}`}</button>)}</div>
        <div className="mt-9"><h2 className="text-lg font-semibold">Timeline</h2>
          {!timeline.length ? <p className="mt-4 text-sm text-slate-500">No timeline activity yet.</p> : <ol className="mt-4 space-y-5 border-l border-slate-200 pl-5">{timeline.map((entry, index) => <li key={`${entry.at}-${index}`} className="relative"><span className="absolute -left-[1.55rem] top-1 h-2.5 w-2.5 rounded-full bg-indigo-500 ring-4 ring-white" /><p className="text-sm font-medium">{entry.type === "note" ? entry.note : `${entry.from ? `${entry.from} → ` : ""}${entry.to || entry.type}`}</p><p className="mt-1 text-xs text-slate-500">{entry.at ? new Date(entry.at).toLocaleString() : ""}</p></li>)}</ol>}
        </div>
        <form onSubmit={addNote} className="mt-8 border-t border-slate-100 pt-6"><label htmlFor="note" className="text-sm font-semibold">Add a note</label><textarea id="note" rows="3" required value={note} onChange={(e) => setNote(e.target.value)} placeholder="Share an update with your team..." className="mt-2 w-full rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />{actionError && <p role="alert" className="mt-2 text-sm text-red-700">{actionError}</p>}<button disabled={saving} className="mt-3 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-60">{saving ? "Adding..." : "Add note"}</button></form>
      </div>
    </section>
  );
}
