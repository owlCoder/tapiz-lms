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
      <div className="p-4 h-full flex items-center justify-center text-center">
        <div className="space-y-2">
          <div className="w-10 h-10 rounded-full bg-ink-100 flex items-center justify-center mx-auto">
            <Calendar size={18} className="text-txt-3" />
          </div>
          <p className="text-sm text-txt-3">{t("shared.noDateSelected")}</p>
          <p className="text-xs text-txt-3">{t("shared.clickDate")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 h-full">
      <div className="mb-3">
        <p className="text-xs font-semibold text-txt-2">
          {selectedDate.toLocaleDateString(dateLocale(), { day: "numeric", month: "long", year: "numeric" })}
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {sessions.map((session) => {
          const attended = attendedSessionIds.has(session.id);
          return (
            <div key={session.id} className="rounded-xl border border-border bg-ink-100 p-3 space-y-2">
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


