import { useTranslation } from "react-i18next";
import { latinToCyrillic, nameInitials } from "../../../utils/latinToCyrillic";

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
  facultyLogoUrl?: string | null;
  facultyName?: string | null;
  facultyShortName?: string | null;
  universityName?: string | null;
  universityShortName?: string | null;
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
  facultyLogoUrl,
  facultyName,
  facultyShortName,
  universityName,
  universityShortName,
}: StudentDashboardHeroProps) {
  const { i18n } = useTranslation();
  const isCyrl = i18n.language === "sr-Cyrl";
  const label = (text: string | null | undefined) =>
    text ? (isCyrl ? latinToCyrillic(text) : text) : null;
  const shortLabel = (short: string | null | undefined, full: string | null | undefined) => {
    const s = short ?? (full ? nameInitials(full) : null);
    return label(s);
  };

  return (
    <section className="grid grid-cols-1 gap-7 border-b border-border pb-7 pt-2 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
      <div>
        <div className="mb-3.5 flex items-center gap-3 font-mono text-[10.5px] tracking-[.18em] text-txt-3">
          <span className="h-2 w-2 shrink-0 bg-signal-400 tz-pulse" />
          <span>{dayName} - {dateStr} - {timeStr}</span>
        </div>
        <h1 className="font-display text-[clamp(32px,5vw,56px)] font-semibold leading-[1.02] tracking-tight text-txt-1">
          {greeting},{" "}
          <span className="relative isolate inline-block px-0.5 text-primary-300">
            {firstName}
            <span className="absolute -bottom-1 left-0 right-0 -z-10 h-1.5 bg-signal-400" />
          </span>
          <span className="text-signal-400">.</span>
        </h1>
      </div>
      <div className="flex self-end overflow-hidden border border-border-hi border-t-2 border-t-primary-300 bg-ink-200 shadow-[0_1px_0_rgba(0,0,0,0.03)]">
        {facultyLogoUrl ? (
          <div className="flex flex-1 items-center gap-2 border-r border-border bg-ink-300/45 p-3.5 px-4">
            <img
              src={facultyLogoUrl}
              alt={facultyName ?? "Faculty logo"}
              className="faculty-logo h-8 w-auto max-w-16 shrink-0 object-contain"
            />
            <div className="flex min-w-0 flex-col justify-center">
              {(universityName || universityShortName) && (
                <>
                  <span className="hidden font-mono text-[8px] leading-tight tracking-[.14em] text-txt-4 uppercase sm:block">
                    {label(universityName)}
                  </span>
                  <span className="font-mono text-[8px] leading-tight tracking-[.14em] text-txt-4 uppercase sm:hidden">
                    {shortLabel(universityShortName, universityName)}
                  </span>
                </>
              )}
              {(facultyName || facultyShortName) && (
                <>
                  <span className="hidden font-mono text-[8.5px] font-semibold leading-tight tracking-[.06em] text-txt-3 sm:block">
                    {label(facultyName)}
                  </span>
                  <span className="font-mono text-[8.5px] font-semibold leading-tight tracking-[.06em] text-txt-3 sm:hidden">
                    {shortLabel(facultyShortName, facultyName)}
                  </span>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-1 flex-col border-r border-border bg-ink-300/45 p-3.5 px-4">
            <div className="font-mono text-[9.5px] tracking-[.18em] text-txt-3">{enrollmentLabel}</div>
            <div className="mt-1.5 font-mono text-[22px] font-semibold leading-none text-primary-300">
              {enrolledSubjectsCount}
            </div>
          </div>
        )}
        <div className="flex flex-1 flex-col border-r border-border p-3.5 px-4">
          <div className="font-mono text-[9.5px] tracking-[.18em] text-txt-3">{attendanceLabel}</div>
          <div className="mt-1.5 font-mono text-[22px] font-semibold leading-none text-primary-300">
            {overallAttendancePct !== null ? `${overallAttendancePct}%` : "-"}
          </div>
          {hasSelectedSubject && (
            <div className="mt-0.5 font-mono text-[9px] text-txt-4">{forSubjectLabel}</div>
          )}
        </div>
        {facultyLogoUrl && (
          <div className="flex flex-1 flex-col border-r border-border bg-ink-300/25 p-3.5 px-4 last:border-r-0">
            <div className="font-mono text-[9.5px] tracking-[.18em] text-txt-3">{enrollmentLabel}</div>
            <div className="mt-1.5 font-mono text-[22px] font-semibold leading-none text-primary-300">
              {enrolledSubjectsCount}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
