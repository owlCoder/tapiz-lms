import type { ReactNode } from "react";
import { Surface } from "@tapizlabs/ui";
import { TileDoodle } from "../../features/dashboard";

export function FMDashboardKpiCard({ label, value, sub, icon }: { label: string; value: string; sub?: string; icon: ReactNode }) {
  return (
    <Surface radius="xl" className="relative isolate flex flex-col gap-1.5 overflow-hidden border-border/60 shadow-sm">
      <TileDoodle icon={icon} />
      <div className="mb-0.5 flex items-center gap-2">
        <span className="text-primary-300">{icon}</span>
        <div className="text-xs font-semibold text-txt-3">{label}</div>
      </div>
      <div className="font-display text-2xl font-bold leading-none text-txt-1">{value}</div>
      {sub && <div className="text-xs text-txt-4">{sub}</div>}
    </Surface>
  );
}
