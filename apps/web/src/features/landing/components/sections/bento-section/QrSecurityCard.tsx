import { AnimatedBar } from "./AnimatedBar";
import type { InViewCardProps } from "./types";

export function QrSecurityCard({ inView }: InViewCardProps) {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-4">
      <div
        className="relative transition-opacity duration-500 ease-out"
        style={{ opacity: inView ? 1 : 0, transitionDelay: "200ms" }}
      >
        <div className="absolute -top-2 -left-2 w-4 h-4 border-t-2 border-l-2 border-primary-300" />
        <div className="absolute -top-2 -right-2 w-4 h-4 border-t-2 border-r-2 border-primary-300" />
        <div className="absolute -bottom-2 -left-2 w-4 h-4 border-b-2 border-l-2 border-primary-300" />
        <div className="absolute -bottom-2 -right-2 w-4 h-4 border-b-2 border-r-2 border-primary-300" />
        <div className="w-28 h-28 flex items-center justify-center bg-ink-300 border border-border">
          <svg width="72" height="72" viewBox="0 0 24 24" fill="none" className="text-txt-1">
            <rect x="3" y="3" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.5" />
            <rect x="5" y="5" width="3" height="3" fill="currentColor" />
            <rect x="14" y="3" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.5" />
            <rect x="16" y="5" width="3" height="3" fill="currentColor" />
            <rect x="3" y="14" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.5" />
            <rect x="5" y="16" width="3" height="3" fill="currentColor" />
            <path d="M14 14h.01M18 14h.01M14 18h.01M18 18h.01M16 16h.01" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </div>
      </div>
      <div className="w-full font-mono text-[10px] transition-opacity duration-500 ease-out" style={{ opacity: inView ? 1 : 0, transitionDelay: "400ms" }}>
        <div className="flex justify-between mb-1 text-txt-4">
          <span>osvežava se za</span>
          <span className="text-primary-300">18s</span>
        </div>
        <AnimatedBar value={60} color="var(--color-primary-300)" delay={500} inView={inView} />
      </div>
      <div className="font-mono text-[10px] text-center text-txt-4">
        Jedinstven · Vremenski ograničen
        <br />
        Vezan za termin i studenta
      </div>
    </div>
  );
}
