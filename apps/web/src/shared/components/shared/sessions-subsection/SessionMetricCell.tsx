import { Clock } from "@tapizlabs/ui";
import type { ReactNode } from "react";

type SessionMetricCellProps = {
  label: string;
  children: ReactNode;
  footer?: string;
  expiring?: boolean;
  withBorder?: boolean;
};

export function SessionMetricCell({ label, children, footer, expiring = false, withBorder = true }: SessionMetricCellProps) {
  return (
    <div className={`px-3.5 py-3 ${withBorder ? "border-r border-border" : ""}`}>
      <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-txt-4">{label}</div>
      <div className="flex items-center gap-1.5">
        <Clock size={12} className={expiring ? "text-warn" : "text-txt-4"} />
        <span className={`text-xs ${expiring ? "font-semibold text-warn" : "font-semibold text-txt-2"}`}>
          {children}
        </span>
      </div>
      {footer && <div className="mt-1 text-[12px] text-txt-4">{footer}</div>}
    </div>
  );
}
