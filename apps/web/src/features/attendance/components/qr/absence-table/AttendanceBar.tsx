import type { AttendanceBarProps } from "./types";

function resolveBarColor(percent: number) {
  if (percent === 0) return "var(--color-warn)";
  if (percent < 25) return "var(--color-signal-400)";
  return "var(--color-good)";
}

export function AttendanceBar({ attended, total }: AttendanceBarProps) {
  if (total === 0) {
    return <span className="text-[11px] text-txt-4">-</span>;
  }

  const percent = Math.round((attended / total) * 100);

  return (
    <div className="flex items-center gap-2 min-w-[90px]">
      <div className="relative h-1 flex-1 rounded-full bg-ink-400 overflow-hidden">
        <div className="absolute inset-y-0 left-0" style={{ width: `${percent}%`, background: resolveBarColor(percent) }} />
      </div>
      <span className="text-[11px] whitespace-nowrap text-txt-3">
        {attended}/{total}
      </span>
    </div>
  );
}
