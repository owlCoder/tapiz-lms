interface StudentDashboardHeroProps {
  dayName: string;
  dateStr: string;
  timeStr: string;
  greeting: string;
  firstName: string;
  enrolledSubjectsCount: number;
  overallAttendancePct: number | null;
  hasSelectedSubject: boolean;
  enrollmentLabel: string;
  attendanceLabel: string;
  forSubjectLabel: string;
}

export function StudentDashboardHero({
  dayName,
  dateStr,
  timeStr,
  greeting,
  firstName,
  enrolledSubjectsCount,
  overallAttendancePct,
  hasSelectedSubject,
  enrollmentLabel,
  attendanceLabel,
  forSubjectLabel,
}: StudentDashboardHeroProps) {
  return (
    <section className="grid grid-cols-1 gap-7 border-b border-border pb-7 pt-2 lg:grid-cols-2">
      <div>
        <div className="mb-3.5 flex items-center gap-3 font-mono text-[10.5px] tracking-[.18em] text-txt-3">
          <span className="h-2 w-2 shrink-0 bg-signal-400 tz-pulse" />
          <span>{dayName} - {dateStr} - {timeStr}</span>
        </div>
        <h1 className="font-display text-[clamp(32px,5vw,56px)] font-semibold leading-[1.02] tracking-tight">
          {greeting},{" "}
          <span className="relative isolate inline-block px-0.5 text-primary-300">
            {firstName}
            <span className="absolute -bottom-1 left-0 right-0 -z-10 h-1.5 bg-signal-400" />
          </span>
          <span className="text-signal-400">.</span>
        </h1>
      </div>
      <div className="flex self-end border border-border bg-ink-200">
        <div className="flex flex-1 flex-col border-r border-border p-3.5 px-4">
          <div className="font-mono text-[9.5px] tracking-[.18em] text-txt-3">{enrollmentLabel}</div>
          <div className="mt-1.5 font-mono text-[22px] font-semibold leading-none text-primary-300">
            {enrolledSubjectsCount}
          </div>
        </div>
        <div className="flex flex-1 flex-col border-r border-border p-3.5 px-4">
          <div className="font-mono text-[9.5px] tracking-[.18em] text-txt-3">{attendanceLabel}</div>
          <div className="mt-1.5 font-mono text-[22px] font-semibold leading-none text-primary-300">
            {overallAttendancePct !== null ? `${overallAttendancePct}%` : "-"}
          </div>
          {hasSelectedSubject && (
            <div className="mt-0.5 font-mono text-[9px] text-txt-4">{forSubjectLabel}</div>
          )}
        </div>
      </div>
    </section>
  );
}
