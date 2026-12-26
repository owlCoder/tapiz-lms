import "./week-strip.css";

const WEEKS = 15;

/** Decoration shared by the public pages: the fifteen teaching weeks, lit up to `current`. */
export function WeekStrip({ current = 12, gap }: { current?: number; gap?: number }) {
  return (
    <span className="site-weeks" aria-hidden="true">
      {Array.from({ length: WEEKS }, (_, index) => {
        const week = index + 1;
        const state = week === gap ? "is-gap" : week === current ? "is-now" : week < current ? "is-done" : "";
        return <i key={week} className={state} />;
      })}
    </span>
  );
}
