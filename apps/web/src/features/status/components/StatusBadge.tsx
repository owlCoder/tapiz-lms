import { INC_COLOR, SVC_COLOR } from "../constants";
import type { IncidentStatus, ServiceStatus } from "../types";

interface StatusBadgeProps {
  status: ServiceStatus | IncidentStatus;
  label: string;
}

export function StatusBadge({ status, label }: StatusBadgeProps) {
  const cfg = SVC_COLOR[status as ServiceStatus] ?? INC_COLOR[status as IncidentStatus];
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-bold font-mono whitespace-nowrap shrink-0"
      style={{ color: cfg.color, background: cfg.bg, border: `1px solid ${cfg.color}30` }}
    >
      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: cfg.color }} />
      {label}
    </span>
  );
}
