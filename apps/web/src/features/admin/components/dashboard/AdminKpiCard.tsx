export function AdminKpiCard({ label, value, sub, icon }: { label: string; value: string; sub?: string; icon: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-border/70 bg-ink-200 p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-0.5">
        <span className="text-primary-300">{icon}</span>
        <div className="text-[11px] font-semibold text-txt-3">{label}</div>
      </div>
      <div className="font-display font-bold text-[28px] leading-none text-txt-1">{value}</div>
      {sub && <div className="text-[11px] text-txt-4">{sub}</div>}
    </div>
  );
}
