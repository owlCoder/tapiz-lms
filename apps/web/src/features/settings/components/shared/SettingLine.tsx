import type { ReactNode } from "react";

interface SettingLineProps {
  label: string;
  hint?: ReactNode;
  danger?: boolean;
  /** The control, on the right. */
  children: ReactNode;
}

export function SettingLine({ label, hint, danger = false, children }: SettingLineProps) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-3 border-t border-(--tapiz-card-border) py-2.5 first:border-t-0">
      <div className="min-w-0 flex-1">
        <p className={`text-sm font-semibold ${danger ? "text-warn" : "text-txt-1"}`}>{label}</p>
        {hint ? <p className="text-xs leading-relaxed text-txt-3">{hint}</p> : null}
      </div>
      <div className="flex shrink-0 items-center gap-2">{children}</div>
    </div>
  );
}
