import type { ReactNode } from "react";
import { Progress } from "@tapizlabs/ui";

interface UsageRowProps {
  title: string;
  detail?: string;
  value: ReactNode;
  /** Shows a bar, 0 to 100. */
  percent?: number | null;
  /** The share at which the bar turns to a warning. */
  warnAt?: number;
  action?: ReactNode;
}

function tone(percent: number, warnAt: number) {
  if (percent >= 100) return "danger" as const;
  return percent >= warnAt ? ("warning" as const) : ("accent" as const);
}

export function UsageRow({ title, detail, value, percent, warnAt = 90, action }: UsageRowProps) {
  return (
    <li className="flex items-center gap-3 border-t border-(--tapiz-card-border) px-4 py-3">
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="text-sm font-semibold text-txt-1 [overflow-wrap:anywhere]">{title}</span>
          <span className="text-xs tabular-nums text-txt-2">{value}</span>
        </div>
        {percent != null && <Progress value={percent} max={100} tone={tone(percent, warnAt)} />}
        {detail && <p className="text-xs text-txt-3 [overflow-wrap:anywhere]">{detail}</p>}
      </div>
      {action}
    </li>
  );
}
