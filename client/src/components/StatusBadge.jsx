const tones = {
  up: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  resolved: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  low: "bg-slate-100 text-slate-700 ring-slate-500/20",
  medium: "bg-amber-50 text-amber-700 ring-amber-600/20",
  investigating: "bg-amber-50 text-amber-700 ring-amber-600/20",
  unknown: "bg-slate-100 text-slate-600 ring-slate-500/20",
  open: "bg-red-50 text-red-700 ring-red-600/20",
  down: "bg-red-50 text-red-700 ring-red-600/20",
  high: "bg-orange-50 text-orange-700 ring-orange-600/20",
  critical: "bg-red-50 text-red-700 ring-red-600/20"
};

export default function StatusBadge({ value }) {
  const label = value || "unknown";
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${tones[label] || tones.unknown}`}>{label}</span>;
}
