// Horizontal progress bar showing a student's score relative to max points.
// When a pass threshold is provided, the bar is colored by pass/fail (not raw percentage)
// and a marker line is drawn at the threshold position.
interface ScoreBarProps {
  value: number;
  max: number;
  passThreshold?: number | null;
}

export function ScoreBar({ value, max, passThreshold }: ScoreBarProps) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  const passed = passThreshold != null ? value >= passThreshold : null;
  const color =
    passed === true ? "bg-primary-500" :
    passed === false ? "bg-red-600/80" :
    pct >= 80 ? "bg-primary-500" :
    pct >= 40 ? "bg-amber-500/80" : "bg-red-600/80";
  const markerPct =
    passThreshold != null && max > 0 ? Math.min(100, (passThreshold / max) * 100) : null;
  return (
    <div className="flex items-center gap-2 mt-1">
      <div className="relative flex-1 bg-gray-100 rounded-full h-1.5 overflow-hidden">
        <div
          className={`h-1.5 rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${pct}%` }}
        />
        {markerPct != null && (
          <span
            className="absolute inset-y-0 w-px bg-gray-500/70"
            style={{ left: `${markerPct}%` }}
          />
        )}
      </div>
      <span className="text-[10px] text-gray-400 w-8 text-right shrink-0">{pct}%</span>
    </div>
  );
}
