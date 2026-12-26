import "./semester-track.css";

export interface WeekMark {
  week: number;
  label: string;
  tone: "plan" | "exam" | "now";
}

interface SemesterTrackProps {
  /** Number of teaching weeks. */
  weeks: number;
  /** The running week, 1-based; 0 before the semester starts, `weeks + 1` after it ends. */
  current: number;
  marks?: WeekMark[];
  /** Read instead of the bars, which say nothing on their own. */
  label: string;
  compact?: boolean;
}

/** The semester as a row of weeks: the past in ink, the running week in lime. */
export function SemesterTrack({ weeks, current, marks = [], label, compact = false }: SemesterTrackProps) {
  return (
    <div role="img" aria-label={[label, ...marks.map((mark) => `${mark.week}: ${mark.label}`)].join(". ")}>
      <ol aria-hidden="true" className={`semester-track ${compact ? "is-compact" : ""}`} style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }}>
        {Array.from({ length: weeks }, (_, index) => {
          const week = index + 1;
          const state = week < current ? "is-done" : week === current ? "is-now" : "";
          const mark = marks.find((entry) => entry.week === week);
          return (
            <li key={week} className={state}>
              <b />
              <span>{week}</span>
              {!compact && marks.length > 0 && <em className={mark ? `is-${mark.tone}` : undefined}>{mark?.label}</em>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
