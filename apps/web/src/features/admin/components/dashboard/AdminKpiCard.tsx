export function AdminKpiCard({ label, value, sub, icon }: { label: string; value: string; sub?: string; icon: React.ReactNode }) {
  return (
    <div className="bg-ink-200 p-4.5 flex flex-col gap-1.5">
      <div className="flex items-center gap-2 mb-0.5">
        <span className="text-primary-300">{icon}</span>
        <div className="font-mono text-[9.5px] tracking-[.18em] uppercase text-txt-3">{label}</div>
      </div>
      <div className="font-display font-bold text-[28px] leading-none text-txt-1">{value}</div>
      {sub && <div className="font-mono text-[10px] text-txt-4">{sub}</div>}
    </div>
  );
}
