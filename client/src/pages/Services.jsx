import { useState } from "react";
import { Link } from "react-router-dom";
import { api, payload } from "../api/client";
import useLiveResource from "../api/useLiveResource";
import StatusBadge from "../components/StatusBadge";
import { useToast } from "../context/ToastContext";

const field = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10";
const dateText = (date) => date ? new Date(date).toLocaleString() : "Not checked yet";

export default function Services() {
  const { data: services, loading, error, refresh } = useLiveResource(async () => payload(await api("/api/services")) || [], []);
  const notify = useToast();
  const [form, setForm] = useState({ name: "", url: "", severity: "medium" });
  const [editing, setEditing] = useState("");
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const [demoBusy, setDemoBusy] = useState(false);
  const change = (e) => setForm((current) => ({ ...current, [e.target.name]: e.target.value }));
  const reset = () => { setForm({ name: "", url: "", severity: "medium" }); setEditing(""); };
  const edit = (service) => {
    setEditing(service._id);
    setForm({ name: service.name, url: service.url, severity: service.severity });
  };
  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setActionError("");
    try {
      await api(editing ? `/api/services/${editing}` : "/api/services", {
        method: editing ? "PATCH" : "POST",
        body: JSON.stringify(form)
      });
      notify(editing ? "Service updated" : "Service added");
      reset();
      await refresh();
    } catch (err) { setActionError(err.message); notify(err.message, "error"); }
    finally { setSaving(false); }
  };
  const remove = async (service) => {
    if (!window.confirm(`Delete ${service.name}?`)) return;
    try {
      await api(`/api/services/${service._id}`, { method: "DELETE" });
      notify("Service deleted");
      await refresh();
    } catch (err) { setActionError(err.message); notify(err.message, "error"); }
  };
  const toggleDemo = async () => {
    setDemoBusy(true);
    try {
      const result = payload(await api("/api/demo/toggle", { method: "POST" }));
      notify(`Demo target is now ${result.healthy ? "healthy" : "unhealthy"}`);
    } catch (err) { setActionError(err.message); notify(err.message, "error"); }
    finally { setDemoBusy(false); }
  };

  return (
    <section>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-indigo-600">Monitor</p><h1 className="mt-1.5 text-[26px] font-semibold tracking-tight text-slate-900">Services</h1><p className="mt-1 text-sm text-slate-500">Manage endpoints and review their latest health checks.</p></div>
        <button onClick={toggleDemo} disabled={demoBusy} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-[13px] font-medium text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-60">
          <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />{demoBusy ? "Updating..." : "Toggle Demo Target"}
        </button>
      </div>
      <form onSubmit={submit} className="mb-5 rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-3.5 flex items-center justify-between"><h2 className="text-[13px] font-semibold tracking-tight text-slate-900">{editing ? "Edit service" : "Add a service"}</h2>{editing && <button type="button" onClick={reset} className="rounded-md px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900">Cancel</button>}</div>
        <div className="grid gap-3 md:grid-cols-[1fr_2fr_10rem_auto]">
          <input className={field} name="name" placeholder="Service name" required value={form.name} onChange={change} />
          <input className={field} name="url" type="url" placeholder="https://example.com/health" required value={form.url} onChange={change} />
          <select className={field} name="severity" value={form.severity} onChange={change}><option value="low">Low severity</option><option value="medium">Medium severity</option><option value="high">High severity</option><option value="critical">Critical</option></select>
          <button disabled={saving} className="rounded-lg bg-indigo-600 px-4 py-2.5 text-[13px] font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 disabled:opacity-60">{saving ? "Saving..." : editing ? "Save" : "Add service"}</button>
        </div>
        {actionError && <p role="alert" className="mt-3 rounded-lg border border-rose-100 bg-rose-50 px-3 py-2 text-sm text-rose-700">{actionError}</p>}
      </form>
      <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm">
        {loading && !services ? <div className="p-10 text-center text-sm text-slate-500">Loading services...</div> : error && !services ? <div className="p-10 text-center"><p role="alert" className="text-sm text-rose-700">{error}</p><button onClick={refresh} className="mt-3 rounded-lg px-3 py-2 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50">Try again</button></div> : !services?.length ? <div className="p-10 text-center"><p className="text-sm font-semibold text-slate-800">No services yet</p><p className="mt-1 text-sm text-slate-500">Add your first endpoint above to start monitoring.</p></div> : (
          <>
            {error && <p className="border-b border-amber-100 bg-amber-50/80 px-5 py-3 text-sm text-amber-800">Refresh failed: {error}</p>}
            <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/80 text-[10px] font-semibold uppercase tracking-[0.13em] text-slate-500"><tr><th className="px-5 py-3.5">Service</th><th className="px-5 py-3.5">Status</th><th className="px-5 py-3.5">Severity</th><th className="px-5 py-3.5">Last checked</th><th className="px-5 py-3.5">Actions</th></tr></thead>
              <tbody className="divide-y divide-slate-100/90">{services.map((service) => (
                <tr key={service._id} className="transition-colors hover:bg-slate-50/70">
                  <td className="px-5 py-4"><div className="font-semibold tracking-tight text-slate-900">{service.name}</div><a className="mt-1.5 block max-w-sm truncate font-mono text-[11px] text-slate-500 transition hover:text-indigo-600" href={service.url} target="_blank" rel="noreferrer">{service.url}</a><Link className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 transition hover:text-indigo-800" to={`/status/${service.slug}`}>Public status page <span aria-hidden="true">↗</span></Link></td>
                  <td className="px-5 py-4"><StatusBadge value={service.status} /></td>
                  <td className="px-5 py-4"><StatusBadge value={service.severity} /></td>
                  <td className="px-5 py-4 text-xs text-slate-500 tabular-nums">{dateText(service.lastCheckedAt)}</td>
                  <td className="px-5 py-4"><div className="flex gap-1.5"><button onClick={() => edit(service)} className="rounded-md px-2.5 py-1.5 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50">Edit</button><button onClick={() => remove(service)} className="rounded-md px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50">Delete</button></div></td>
                </tr>
              ))}</tbody>
            </table></div>
          </>
        )}
      </div>
    </section>
  );
}
