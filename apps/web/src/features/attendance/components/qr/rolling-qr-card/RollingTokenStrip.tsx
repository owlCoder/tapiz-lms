type RollingTokenStripProps = {
  counterRef: React.RefObject<HTMLSpanElement | null>;
  progressRef: React.RefObject<HTMLDivElement | null>;
  label: string;
  tagline: string;
};

export function RollingTokenStrip({ counterRef, progressRef, label, tagline }: RollingTokenStripProps) {
  return (
    <div className="space-y-3 rounded-xl border border-border/55 bg-ink-200/52 p-4">
      <div className="flex items-center justify-between text-sm text-txt-3">
        <span>{label}</span>
        <span ref={counterRef} className="font-mono font-semibold tabular-nums text-primary-300">15s</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-300">
        <div ref={progressRef} className="h-full rounded-full bg-primary-400 transition-all duration-1000" style={{ width: "100%" }} />
      </div>
      <p className="text-xs leading-relaxed text-txt-4">{tagline}</p>
    </div>
  );
}
