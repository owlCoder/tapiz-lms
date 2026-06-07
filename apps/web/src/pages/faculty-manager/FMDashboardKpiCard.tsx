import type { ReactNode } from "react";

export function FMDashboardKpiCard({ label, value, sub, icon }: { label: string; value: string; sub?: string; icon: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 bg-ink-200 p-4.5">
      <div className="mb-0.5 flex items-center gap-2">
        <span className="text-primary-300">{icon}</span>
        <div className="font-mono text-[9.5px] uppercase tracking-[.18em] text-txt-3">{label}</div>
      </div>
      <div className="font-display text-[28px] font-bold leading-none text-txt-1">{value}</div>
      {sub && <div className="font-mono text-[10px] text-txt-4">{sub}</div>}
    </div>
  );
}
