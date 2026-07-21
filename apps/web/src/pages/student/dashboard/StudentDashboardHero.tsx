import { useTranslation } from "react-i18next";
import { Activity, BookOpen, CalendarMonth } from "@tapizlabs/ui";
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
    <section className="relative isolate overflow-hidden rounded-2xl border border-border/70 bg-ink-200 shadow-sm">
      <div aria-hidden="true" className="absolute -right-20 -top-24 -z-10 h-72 w-72 rounded-full bg-primary-300/12 blur-3xl" />
      <div aria-hidden="true" className="absolute -bottom-28 left-1/3 -z-10 h-56 w-56 rounded-full bg-signal-400/10 blur-3xl" />
      <div aria-hidden="true" className="absolute right-8 top-8 -z-10 hidden h-24 w-24 rounded-full border border-primary-300/15 lg:block" />

      <div className="grid gap-8 p-5 sm:p-7 lg:grid-cols-[minmax(0,1.35fr)_minmax(300px,0.65fr)] lg:items-end lg:p-8">
        <div className="min-w-0">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-ink-100/75 px-3 py-1.5 text-[11px] font-semibold text-txt-3 shadow-sm backdrop-blur-sm">
            <CalendarMonth size={13} className="text-primary-300" />
            <span>{dayName} · {dateStr} · {timeStr}</span>
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-signal-400 tz-pulse" />
          </div>

          <h1 className="max-w-2xl font-display text-[clamp(34px,5vw,52px)] font-semibold leading-[1.02] tracking-tight text-txt-1">
            {greeting},{" "}
            <span className="relative isolate inline-block text-primary-300">
              {firstName}
              <span className="absolute -bottom-0.5 left-0 right-0 -z-10 h-2 rounded-full bg-signal-400/45" />
            </span>
            <span className="text-signal-400">.</span>
          </h1>

          {(facultyName || facultyShortName || universityName || universityShortName) ? (
            <div className="mt-7 flex max-w-xl items-center gap-3 border-t border-border/70 pt-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-ink-100/80">
                {facultyLogoUrl ? (
                  <img
                    src={facultyLogoUrl}
                    alt={facultyName ?? "Faculty logo"}
                    className="faculty-logo h-8 w-auto max-w-9 object-contain"
                  />
                ) : (
                  <BookOpen size={18} className="text-primary-300" />
                )}
              </div>
              <div className="min-w-0">
                {(universityName || universityShortName) ? (
                  <p className="truncate text-xs text-txt-4">
                    {label(universityName) ?? shortLabel(universityShortName, universityName)}
                  </p>
                ) : null}
                {(facultyName || facultyShortName) ? (
                  <p className="truncate text-sm font-semibold text-txt-2">
                    {label(facultyName) ?? shortLabel(facultyShortName, facultyName)}
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-border bg-ink-100/80 p-4 shadow-sm backdrop-blur-sm">
            <div className="mb-5 flex items-center justify-between gap-3">
              <span className="text-[11px] font-semibold text-txt-3">{enrollmentLabel}</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-300/10 text-primary-300">
                <BookOpen size={15} />
              </span>
            </div>
            <div className="text-3xl font-semibold leading-none text-txt-1">{enrolledSubjectsCount}</div>
            <div className="mt-2 h-1 w-10 rounded-full bg-primary-300" />
          </div>

          <div className="rounded-xl border border-border bg-ink-100/80 p-4 shadow-sm backdrop-blur-sm">
            <div className="mb-5 flex items-center justify-between gap-3">
              <span className="text-[11px] font-semibold text-txt-3">{attendanceLabel}</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-signal-400/10 text-signal-400">
                <Activity size={15} />
              </span>
            </div>
            <div className="text-3xl font-semibold leading-none text-txt-1">
              {overallAttendancePct !== null ? `${overallAttendancePct}%` : "-"}
            </div>
            <div className="mt-2 text-[10px] text-txt-4">{hasSelectedSubject ? forSubjectLabel : "\u00a0"}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
