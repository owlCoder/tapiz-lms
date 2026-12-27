import type { ReactNode } from "react";

export interface StatTile {
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: "good" | "warn";
}

const TONES = { good: "text-good", warn: "text-signal-400" };

/** A few numbers that describe what the page shows, in one card. */
export function StatTiles({ items, className = "" }: { items: StatTile[]; className?: string }) {
  return (
    <dl className={`grid grid-cols-2 gap-px overflow-hidden rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-border) shadow-(--tapiz-card-shadow) ${items.length === 3 ? "sm:grid-cols-3" : "lg:grid-cols-4"} ${className}`}>
      {items.map((item, index) => (
        <div key={item.label} className={`flex min-w-0 flex-col bg-(--tapiz-card-bg) px-4 py-3 ${items.length % 2 === 1 && index === items.length - 1 ? "max-sm:col-span-2" : ""}`}>
          <dt className="truncate text-xs font-semibold text-txt-3">{item.label}</dt>
          <dd className={`font-mono text-2xl font-bold tabular-nums ${item.tone ? TONES[item.tone] : "text-txt-1"}`}>{item.value}</dd>
          {item.hint && <dd className="text-xs text-txt-3">{item.hint}</dd>}
        </div>
      ))}
    </dl>
  );
}
