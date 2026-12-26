import type { ReactNode } from "react";

export function SectionHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="mb-2.5 flex min-h-9 items-center justify-between gap-3">
      <h2 className="text-base font-bold text-txt-1">{title}</h2>
      {action}
    </div>
  );
}
