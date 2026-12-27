interface ScoreRowProps {
  label: string;
  detail: string;
  /** 0 to 100. */
  score: number;
}

export function ScoreRow({ label, detail, score }: ScoreRowProps) {
  const color = score >= 75 ? "bg-good" : score >= 50 ? "bg-warning" : "bg-warn";
  return (
    <div className="min-w-0 space-y-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-semibold text-txt-1">{label}</span>
        <span className="font-mono text-sm font-bold tabular-nums text-txt-1">{Math.round(score)}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-(--tapiz-bg-surface-muted)">
        {/* The width is a runtime share, so it cannot be a class. */}
        <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.min(100, Math.max(0, score))}%` }} />
      </div>
      <p className="text-xs text-txt-3">{detail}</p>
    </div>
  );
}
