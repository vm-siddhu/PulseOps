import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const links = [
  ["/dashboard", "Dashboard"],
  ["/services", "Services"],
  ["/incidents", "Incidents"]
];

export default function AppShell() {
  const [open, setOpen] = useState(false);
  const { logout } = useAuth();
  const navigate = useNavigate();
  const signOut = () => {
    logout();
    navigate("/login");
  };
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 md:flex">
      {open && <button aria-label="Close menu" onClick={() => setOpen(false)} className="fixed inset-0 z-20 bg-slate-950/50 md:hidden" />}
      <aside className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col bg-slate-950 px-5 py-6 text-white transition-transform md:static md:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <NavLink to="/dashboard" className="mb-10 flex items-center gap-3 px-2 text-lg font-bold tracking-tight">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-500 text-sm">P</span> PulseOps
        </NavLink>
        <nav className="space-y-1">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} onClick={() => setOpen(false)} className={({ isActive }) => `block rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? "bg-white/10 text-white" : "text-slate-400 hover:bg-white/5 hover:text-white"}`}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto border-t border-white/10 pt-4">
          <button onClick={signOut} className="w-full rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-400 hover:bg-white/5 hover:text-white">Log out</button>
        </div>
      </aside>
      <main className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-8">
          <button className="rounded-lg border border-slate-200 px-3 py-2 text-sm md:hidden" onClick={() => setOpen(true)} aria-label="Open navigation">Menu</button>
          <div className="text-sm font-medium text-slate-500">Service reliability</div>
        </header>
        <div className="mx-auto w-full max-w-7xl p-4 sm:p-8"><Outlet /></div>
      </main>
    </div>
  );
}
