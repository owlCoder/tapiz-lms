import { useNamespace } from '../../../i18n/useNamespace';
import { Calendar } from "@tapizlabs/ui";
import { TypeBadge } from "../../../features/attendance";
import type { SessionType } from "../../../constants/SessionTypes";
import type { CalendarDayDetailProps, MinimalSession } from "./types";
import { dateLocale } from "../../../utils/date";

export function CalendarDayDetail<TSession extends MinimalSession>({
  selectedDate, sessions, attendedSessionIds, showAttendance,
}: CalendarDayDetailProps<TSession>) {
  const { t } = useNamespace('calendar');

  if (!selectedDate || sessions.length === 0) {
    return (
      <div className="relative isolate flex min-h-105 items-center justify-center overflow-hidden p-6 text-center">
        <Calendar aria-hidden="true" className="absolute -bottom-12 -right-10 h-40 w-40 rotate-12 text-primary-300 opacity-[0.05]" />
        <div className="relative z-10">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-primary-300/18 bg-primary-300/9 text-primary-300 shadow-sm">
            <Calendar size={26} />
          </div>
          <p className="text-base font-semibold text-txt-1">{t("shared.noDateSelected")}</p>
          <p className="mt-2 text-sm text-txt-3">{t("shared.clickDate")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full p-5 sm:p-6">
      <div className="mb-4 border-b border-border/45 pb-4">
        <p className="text-base font-semibold text-txt-1">
          {selectedDate.toLocaleDateString(dateLocale(), { day: "numeric", month: "long", year: "numeric" })}
        </p>
      </div>
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        {sessions.map((session) => {
          const attended = attendedSessionIds.has(session.id);
          return (
            <div key={session.id} className="space-y-3 rounded-2xl border border-border/55 bg-ink-200/70 p-4 shadow-sm">
              <div className="flex justify-between items-start gap-2">
                <div className="min-w-0">
                  {session.subjectName && (
                    <p className="text-[11px] font-bold text-primary-300 truncate mb-0.5">
                      {session.subjectName}
                    </p>
                  )}
                  <p className="text-sm font-semibold text-txt-1">
                    {t("shared.sessionNumber", { number: session.sessionNumber })}
                  </p>
                  <p className="text-xs text-txt-3 mt-0.5">
                    {new Date(session.createdAt).toLocaleTimeString(dateLocale(), { hour: "2-digit", minute: "2-digit" })}
                  </p>
                  {session.assistantName && (
                    <p className="text-xs text-txt-3">{session.assistantName}</p>
                  )}
                </div>
                <TypeBadge type={session.sessionType as SessionType} />
              </div>
              {showAttendance && (
                <span className={`inline-block text-xs font-medium px-2.5 py-0.5 rounded-md ${attended ? "bg-good/15 text-good" : "bg-warn/10 text-warn"}`}>
                  {attended ? t("shared.attendanceRecorded") : t("shared.noAttendance")}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

