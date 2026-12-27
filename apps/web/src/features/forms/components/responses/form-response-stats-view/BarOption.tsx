import type { BarOptionProps } from "./types";

export function BarOption({ text, count, percentage }: BarOptionProps) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="min-w-0 wrap-break-word text-txt-1">{text}</span>
        <span className="shrink-0 font-mono text-xs text-txt-3">{count} · {percentage}%</span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-ink-300">
        <div className="h-full rounded-full bg-(--tapiz-selected)" style={{ width: `${percentage}%` }} />
      </div>
    </div>
  );
}
