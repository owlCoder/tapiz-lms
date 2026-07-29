import { Clock } from "@tapizlabs/ui";
import type { ReactNode } from "react";

type SessionMetricCellProps = {
  label: string;
  children: ReactNode;
  footer?: string;
  expiring?: boolean;
};

export function SessionMetricCell({ label, children, footer, expiring = false }: SessionMetricCellProps) {
  return (
    <div className="px-4 py-4 sm:px-5">
      <div className="mb-1 text-2xs font-semibold text-txt-4">{label}</div>
      <div className="flex items-center gap-1.5">
        <Clock size={12} className={expiring ? "text-warn" : "text-txt-4"} />
        <span className={`text-xs ${expiring ? "font-semibold text-warn" : "font-semibold text-txt-2"}`}>
          {children}
        </span>
      </div>
      {footer && <div className="mt-1 text-xs text-txt-4">{footer}</div>}
    </div>
  );
}
