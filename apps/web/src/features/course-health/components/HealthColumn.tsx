import type { ReactNode } from "react";
import { EmptyState } from "@tapizlabs/ui";

interface HealthColumnProps {
  title: string;
  icon: ReactNode;
  count: number;
  empty: { title: string; description: string };
  children: ReactNode;
}

/** One kind of signal: a long list scrolls inside the column, so the page itself does not. */
export function HealthColumn({ title, icon, count, empty, children }: HealthColumnProps) {
  return (
    <section className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) shadow-(--tapiz-card-shadow)">
      <h2 className="flex items-center gap-2 border-b border-(--tapiz-card-border) px-4 py-3 text-sm font-semibold text-txt-1">
        {icon}
        <span className="min-w-0 flex-1 truncate">{title}</span>
        <span className="font-mono text-xs tabular-nums text-txt-3">{count}</span>
      </h2>
      {count === 0 ? (
        <EmptyState size="compact" surface={false} icon={icon} title={empty.title} description={empty.description} />
      ) : (
        <ul className="max-h-[calc(100svh-24rem)] min-h-0 flex-1 divide-y divide-(--tapiz-card-border) overflow-y-auto">{children}</ul>
      )}
    </section>
  );
}
