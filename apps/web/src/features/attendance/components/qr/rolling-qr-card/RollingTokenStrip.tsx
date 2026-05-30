type RollingTokenStripProps = {
  counterRef: React.RefObject<HTMLSpanElement | null>;
  progressRef: React.RefObject<HTMLDivElement | null>;
  label: string;
  tagline: string;
};

export function RollingTokenStrip({ counterRef, progressRef, label, tagline }: RollingTokenStripProps) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between font-mono text-xs text-gray-400">
        <span>{label}</span>
        <span ref={counterRef} className="font-bold text-primary-500">15s</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
        <div ref={progressRef} className="h-full rounded-full bg-primary-400 transition-all duration-1000" style={{ width: "100%" }} />
      </div>
      <p className="pt-0.5 text-center font-mono text-[10px] text-gray-400">{tagline}</p>
    </div>
  );
}
