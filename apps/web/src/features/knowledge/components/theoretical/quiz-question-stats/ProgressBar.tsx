import type { ProgressBarProps } from "./types";

export function ProgressBar({ value }: ProgressBarProps) {
  const color = value >= 70 ? "var(--color-good)" : value >= 40 ? "var(--color-warn)" : "var(--color-danger, #f87171)";

  return (
    <div className="flex items-center gap-2 min-w-0">
      <div className="flex-1 h-1.5 rounded-full overflow-hidden bg-border-hi">
        <div className="h-full rounded-full transition-all" style={{ width: `${value}%`, background: color }} />
      </div>
      <span className="text-[10px] font-mono w-8 text-right shrink-0 text-txt-3">{value}%</span>
    </div>
  );
}
