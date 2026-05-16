// Horizontal progress bar showing a student's score relative to max points.
interface ScoreBarProps {
  value: number;
  max: number;
}

export function ScoreBar({ value, max }: ScoreBarProps) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  const color =
    pct >= 80 ? "bg-primary-500" :
    pct >= 60 ? "bg-amber-500/80" :
    pct >= 40 ? "bg-amber-500/80"   : "bg-red-600/80";
  return (
    <div className="flex items-center gap-2 mt-1">
      <div className="flex-1 bg-gray-100 rounded-full h-1.5 overflow-hidden">
        <div
          className={`h-1.5 rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-[10px] text-gray-400 w-8 text-right shrink-0">{pct}%</span>
    </div>
  );
}
