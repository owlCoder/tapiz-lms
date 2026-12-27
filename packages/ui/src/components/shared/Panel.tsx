import type { ReactNode } from "react";
import type { BaseProps } from "../../types";

export interface PanelProps extends BaseProps {
  title: ReactNode;
  icon?: ReactNode;
  /** Shown in a pill beside the title. */
  count?: number;
  /** One small button on the right of the header. */
  action?: ReactNode;
  children: ReactNode;
}

/** The block of a page: a flat card with a one-line header. Its rows draw their own dividers. */
export function Panel({ title, icon, count, action, children, className = "" }: PanelProps) {
  return (
    <section className={`flex min-w-0 flex-col overflow-hidden rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) shadow-(--tapiz-card-shadow) ${className}`}>
      <header className="flex min-h-14 flex-wrap items-center gap-2 px-4 py-2.5">
        <h2 className="flex min-w-0 grow items-center gap-2 text-base font-semibold text-txt-1">
          {icon}
          <span className="truncate">{title}</span>
          {count !== undefined && count > 0 && <span className="rounded-full bg-(--tapiz-bg-surface-muted) px-2 py-0.5 text-xs font-semibold tabular-nums">{count}</span>}
        </h2>
        {action}
      </header>
      {children}
    </section>
  );
}
