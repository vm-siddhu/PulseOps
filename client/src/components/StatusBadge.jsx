const tones = {
  up: "border-emerald-200/80 bg-emerald-50/80 text-emerald-700",
  resolved: "border-emerald-200/80 bg-emerald-50/80 text-emerald-700",
  low: "border-slate-200 bg-slate-50 text-slate-600",
  medium: "border-amber-200/80 bg-amber-50/80 text-amber-700",
  investigating: "border-amber-200/80 bg-amber-50/80 text-amber-700",
  unknown: "border-slate-200 bg-slate-50 text-slate-600",
  open: "border-rose-200/80 bg-rose-50/80 text-rose-700",
  down: "border-rose-200/80 bg-rose-50/80 text-rose-700",
  high: "border-orange-200/80 bg-orange-50/80 text-orange-700",
  critical: "border-rose-200/80 bg-rose-50/80 text-rose-700"
};

const dots = {
  up: "bg-emerald-500",
  resolved: "bg-emerald-500",
  low: "bg-slate-400",
  medium: "bg-amber-500",
  investigating: "bg-amber-500",
  unknown: "bg-slate-400",
  open: "bg-rose-500",
  down: "bg-rose-500",
  high: "bg-amber-500",
  critical: "bg-rose-500"
};

export default function StatusBadge({ value }) {
  const label = value || "unknown";
  return <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize shadow-sm shadow-slate-950/[0.02] ${tones[label] || tones.unknown}`}>
    <span className={`h-1.5 w-1.5 rounded-full ${dots[label] || dots.unknown}`} />
    {label}
  </span>;
}
