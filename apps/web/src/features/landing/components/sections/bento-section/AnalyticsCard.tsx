import type { InViewCardProps } from "./types";

const ATTENDANCE_BARS = [82, 91, 74, 95, 88, 100, 78, 93, 86, 97, 72, 89];
const WEEKS = ["1n", "2n", "3n", "4n", "5n"];

export function AnalyticsCard({ inView }: InViewCardProps) {
  return (
    <div className="flex flex-col h-full font-mono text-[11px]">
      <div className="text-[10px] font-bold tracking-widest mb-1 text-txt-4">PRISUSTVO · 30 DANA</div>
      <div className="font-display text-4xl font-black mb-4 leading-none text-txt-1">
        {inView ? "94%" : "-"}
      </div>
      <div className="flex items-end gap-1 flex-1 min-h-20">
        {ATTENDANCE_BARS.map((value, index) => (
          <div key={`${value}-${index}`} className="flex-1 flex flex-col items-center gap-1">
            <div
              className={`w-full transition-all duration-500 ease-out ${index === ATTENDANCE_BARS.length - 4 ? "bg-primary-300" : "bg-ink-400"}`}
              style={{ height: inView ? `${value * 0.8}px` : "0px", transitionDelay: `${index * 40}ms`, minHeight: 2 }}
            />
          </div>
        ))}
      </div>
      <div className="flex justify-between mt-2 text-txt-4">
        {WEEKS.map((week) => (
          <span key={week}>{week}</span>
        ))}
      </div>
    </div>
  );
}
