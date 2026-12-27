import type { ReactNode } from "react";

interface RibbonGroupProps {
  label: string;
  children: ReactNode;
}

export function RibbonGroup({ label, children }: RibbonGroupProps) {
  return (
    <div role="group" aria-label={label} className="flex shrink-0 flex-col gap-1 border-r border-(--tapiz-card-border) px-2 last:border-r-0">
      <div className="flex min-h-14 flex-1 items-center justify-center gap-1">{children}</div>
      <span className="text-center text-3xs font-medium whitespace-nowrap text-txt-4" aria-hidden="true">{label}</span>
    </div>
  );
}
