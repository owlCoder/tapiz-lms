import type { AnimatedBarProps } from "./types";

export function AnimatedBar({ value, color, delay = 0, inView }: AnimatedBarProps) {
  return (
    <div className="h-1 w-full bg-ink-400">
      <div
        className="h-full transition-all duration-700 ease-out"
        style={{ width: inView ? `${value}%` : "0%", background: color, transitionDelay: `${delay}ms` }}
      />
    </div>
  );
}
