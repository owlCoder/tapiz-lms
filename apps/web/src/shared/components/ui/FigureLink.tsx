import type { ReactNode } from "react";
import { Link } from "react-router-dom";

interface FigureLinkProps {
  to: string;
  label: string;
  value: ReactNode;
  icon: ReactNode;
  /** What about this number needs attention, or what it counts. */
  hint?: string;
  attention?: boolean;
}

/** A number that leads to the list it counts. */
export function FigureLink({ to, label, value, icon, hint, attention = false }: FigureLinkProps) {
  return (
    <Link to={to} className="flex min-w-0 flex-col gap-1 rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) p-4 shadow-(--tapiz-card-shadow) hover:border-(--tapiz-accent)">
      <span className="flex items-center gap-2">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-(--tapiz-accent-soft) text-txt-1" aria-hidden="true">{icon}</span>
        <span className="min-w-0 text-sm leading-tight font-semibold wrap-break-word text-txt-2">{label}</span>
      </span>
      <span className="font-mono text-3xl font-bold tabular-nums text-txt-1">{value}</span>
      {hint ? <span className={`text-xs ${attention ? "font-semibold text-signal-400" : "text-txt-3"}`}>{hint}</span> : null}
    </Link>
  );
}
