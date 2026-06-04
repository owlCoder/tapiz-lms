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
    <div className={`px-3.5 py-2.5 ${withBorder ? "border-r border-border" : ""}`}>
      <div className="kicker mb-1 text-txt-4">{label}</div>
      <div className="flex items-center gap-1">
        <Clock size={10} className={expiring ? "text-warn" : "text-txt-4"} />
        <span className={`font-mono text-[10px] ${expiring ? "font-semibold text-warn" : "text-txt-2"}`}>
          {children}
        </span>
      </div>
      {footer && <div className="mt-0.5 font-mono text-[9px] text-txt-4">{footer}</div>}
    </div>
  );
}
