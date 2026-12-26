import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const links = [
  ["/dashboard", "Dashboard", "dashboard"],
  ["/services", "Services", "services"],
  ["/incidents", "Incidents", "incidents"]
];

const pageLabels = {
  "/dashboard": ["Overview", "Dashboard"],
  "/services": ["Monitoring", "Services"],
  "/incidents": ["Response", "Incidents"]
};

function NavIcon({ name }) {
  const paths = {
    dashboard: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="4" rx="1.5" /><rect x="13.5" y="11.5" width="7" height="9" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /></>,
    services: <><path d="M4 7h16M4 12h16M4 17h16" /><circle cx="8" cy="7" r="1" /><circle cx="16" cy="12" r="1" /><circle cx="10" cy="17" r="1" /></>,
    incidents: <><path d="M12 3.5 21 20H3l9-16.5Z" /><path d="M12 9v4.5M12 17h.01" /></>
  };
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]">{paths[name]}</svg>;
}

export default function AppShell() {
  const [open, setOpen] = useState(false);
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [eyebrow, title] = pageLabels[pathname] || ["Incident details", "Incident"];
  const signOut = () => {
    logout();
    navigate("/login");
  };
  return (
    <div className="min-h-screen bg-slate-50/80 text-slate-900 md:flex">
      {open && <button aria-label="Close menu" onClick={() => setOpen(false)} className="fixed inset-0 z-20 bg-slate-950/50 md:hidden" />}
      <aside className={`fixed inset-y-0 left-0 z-30 flex w-[260px] flex-col border-r border-white/[0.06] bg-slate-950 px-4 py-5 text-white shadow-2xl shadow-slate-950/10 transition-transform md:sticky md:top-0 md:h-screen md:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <NavLink to="/dashboard" className="mb-10 flex items-center gap-3 px-2 py-1 text-[15px] font-semibold tracking-tight">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-400 to-indigo-600 shadow-lg shadow-indigo-950/30">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5"><path d="M3 12h4l2.2-5.5L13 18l2.2-6H21" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
          <span>Pulse<span className="text-indigo-300">Ops</span></span>
        </NavLink>
        <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Workspace</p>
        <nav className="space-y-1">
          {links.map(([to, label, icon]) => (
            <NavLink key={to} to={to} onClick={() => setOpen(false)} className={({ isActive }) => `group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-colors ${isActive ? "bg-white/[0.09] text-white" : "text-slate-400 hover:bg-white/[0.05] hover:text-slate-100"}`}>
              {({ isActive }) => <>
                {isActive && <span className="absolute inset-y-2 left-0 w-[2px] rounded-full bg-indigo-400" />}
                <span className={isActive ? "text-indigo-300" : "text-slate-500 group-hover:text-slate-300"}><NavIcon name={icon} /></span>
                {label}
              </>}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto border-t border-white/[0.08] pt-4">
          <button onClick={signOut} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13px] font-medium text-slate-400 transition-colors hover:bg-white/[0.05] hover:text-white">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]"><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></svg>
            Log out
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 flex h-[68px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-xl sm:px-8">
          <div className="flex items-center gap-4">
            <button className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 md:hidden" onClick={() => setOpen(true)} aria-label="Open navigation">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="h-5 w-5"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            </button>
            <div><p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-400">{eyebrow}</p><p className="mt-0.5 text-sm font-semibold tracking-tight text-slate-800">{title}</p></div>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-emerald-50/70 px-3 py-1.5 text-[11px] font-medium text-emerald-800">
            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" /></span>
            Live monitoring <span className="text-emerald-700/60">·</span> <span className="tabular-nums text-emerald-700/70">30s</span>
          </div>
        </header>
        <div className="mx-auto w-full max-w-[1440px] p-4 sm:p-7 lg:p-9"><Outlet /></div>
      </main>
    </div>
  );
}
