import type { ReactNode } from "react";
import { Link } from "react-router-dom";

export function AboutLink({ to, icon, children }: { to: string; icon: ReactNode; children: ReactNode }) {
  return (
    <Link to={to} target="_blank" rel="noopener noreferrer" className="flex min-h-9 min-w-0 items-center gap-2 rounded-lg border border-(--tapiz-card-border) px-2.5 py-1.5 text-xs font-semibold text-txt-1 hover:border-txt-3 hover:bg-(--tapiz-hover)">
      <span className="shrink-0 text-txt-3" aria-hidden="true">{icon}</span>
      <span className="truncate">{children}</span>
    </Link>
  );
}
