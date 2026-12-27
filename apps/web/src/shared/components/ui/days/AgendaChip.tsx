import type { ReactNode } from "react";

/** How one agenda line stands, when there is nothing to press. */
export function AgendaChip({ children }: { children: ReactNode }) {
  return <span className="whitespace-nowrap rounded-full bg-(--tapiz-bg-surface-muted) px-2.5 py-1 text-xs font-semibold">{children}</span>;
}
