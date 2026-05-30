import type { SortThProps } from "./types";

export function SortTh({ col, sortKey, sortDir, onToggle, children }: SortThProps) {
  const active = sortKey === col;

  return (
    <th
      onClick={() => onToggle(col)}
      className={`px-4 py-2.5 text-left font-mono text-[9px] font-semibold tracking-[0.18em] uppercase cursor-pointer select-none whitespace-nowrap bg-ink-300 border-b border-border ${
        active ? "text-primary-300" : "text-txt-4"
      }`}
    >
      <span className="inline-flex items-center gap-1">
        {children}
        {active && (
          <svg width="8" height="8" viewBox="0 0 8 8" className="opacity-70 shrink-0">
            {sortDir === "asc"
              ? <polyline points="1,6 4,2 7,6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              : <polyline points="1,2 4,6 7,2" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />}
          </svg>
        )}
      </span>
    </th>
  );
}
