export function SubjectRow({ name, code, terms, pct, enrolled, isAtRisk = false }: {
  name: string; code: string; terms: number; pct: number; enrolled: number; isAtRisk?: boolean;
}) {
  const barColor = isAtRisk
    ? "bg-warn"
    : pct === 0
    ? "bg-txt-4"
    : pct >= 85
    ? "bg-signal-400"
    : pct >= 70
    ? "bg-primary-300"
    : "bg-warn";

  return (
    <div className="grid gap-3.5 items-center py-3.5 border-b border-border last:border-b-0"
      style={{ gridTemplateColumns: "1fr 90px 60px" }}>
      <div>
        <div className="font-display text-sm font-semibold text-txt-1">{name}</div>
        <div className="font-mono text-[10.5px] text-txt-3 tracking-[.06em] mt-0.5">
          {code} · {enrolled} upisanih
          {isAtRisk && <span className="text-warn ml-2">u riziku</span>}
        </div>
        <div className="h-1 bg-ink-300 border border-border mt-2.5 relative">
          <div className={`absolute inset-0 ${barColor} transition-[width_.8s_ease]`} style={{ width: pct === 0 ? "2%" : `${pct}%` }} />
        </div>
      </div>
      <div className="font-mono text-[13px] text-txt-2 text-right">{terms}</div>
      <div className={`font-display text-base font-semibold text-right ${isAtRisk || pct < 70 ? "text-warn" : pct === 0 ? "text-txt-4" : ""}`}>{pct}%</div>
    </div>
  );
}
