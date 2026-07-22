import type { ReactNode } from "react";
import { TileDoodle } from "../../features/dashboard";

export function FMDashboardKpiCard({ label, value, sub, icon }: { label: string; value: string; sub?: string; icon: ReactNode }) {
  return (
    <div className="relative isolate flex flex-col gap-1.5 overflow-hidden rounded-xl border border-border/70 bg-ink-200 p-5 shadow-sm">
      <TileDoodle icon={icon} />
      <div className="mb-0.5 flex items-center gap-2">
        <span className="text-primary-300">{icon}</span>
        <div className="text-[11px] font-semibold text-txt-3">{label}</div>
      </div>
      <div className="font-display text-[28px] font-bold leading-none text-txt-1">{value}</div>
      {sub && <div className="text-[11px] text-txt-4">{sub}</div>}
    </div>
  );
}
