import type { ReactNode } from "react";

interface SettingRowProps {
  label: string;
  hint?: string;
  /** The control, on the right. */
  children: ReactNode;
}

/** One rule of a subject: what it is on the left, its value on the right. */
export function SettingRow({ label, hint, children }: SettingRowProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border py-3 first:border-t-0 first:pt-0">
      <div className="min-w-0 flex-1 basis-56">
        <p className="text-sm font-semibold text-txt-1">{label}</p>
        {hint && <p className="text-xs leading-relaxed text-txt-3">{hint}</p>}
      </div>
      {children}
    </div>
  );
}
