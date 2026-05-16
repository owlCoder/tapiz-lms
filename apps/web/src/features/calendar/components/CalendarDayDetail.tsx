// Right panel — shows session cards for the selected calendar day.
import { Calendar } from "../../../shared/components/icons";
import { TypeBadge } from "../../../features/attendance/components/sessions/TypeBadge";
import type { SessionType } from "../../../constants/SessionTypes";
import type { MinimalSession } from "./SessionCalendar";

interface CalendarDayDetailProps<TSession extends MinimalSession> {
  selectedDate: Date | null;
  sessions: TSession[];
  attendedSessionIds: Set<number>;
  showAttendance: boolean;
}

export function CalendarDayDetail<TSession extends MinimalSession>({
  selectedDate,
  sessions,
  attendedSessionIds,
  showAttendance,
}: CalendarDayDetailProps<TSession>) {
  if (!selectedDate || sessions.length === 0) {
    return (
      <div className="p-4 h-full flex items-center justify-center text-center">
        <div className="space-y-2">
          <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center mx-auto">
            <Calendar size={18} className="text-gray-400" />
          </div>
          <p className="text-sm text-gray-400">Nema odabranog datuma</p>
          <p className="text-xs text-gray-300">Kliknite na datum sa terminima</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 h-full">
      <div className="mb-3">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
          {selectedDate.toLocaleDateString("sr-Latn-RS", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {sessions.map((session) => {
          const attended = attendedSessionIds.has(session.id);
          return (
            <div
              key={session.id}
              className="rounded-xl border border-gray-300 bg-gray-50 p-3 space-y-2"
            >
              <div className="flex justify-between items-start gap-2">
                <div className="min-w-0">
                  {session.subjectName && (
                    <p className="text-[11px] font-bold text-primary-600 uppercase tracking-wide truncate mb-0.5">
                      {session.subjectName}
                    </p>
                  )}
                  <p className="text-sm font-semibold text-gray-900">
                    Termin #{session.sessionNumber}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {new Date(session.createdAt).toLocaleTimeString("sr-RS", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
                <TypeBadge type={session.sessionType as SessionType} />
              </div>
              {showAttendance && (
                <span
                  className={`inline-block text-xs font-medium px-2.5 py-0.5 rounded-md ${
                    attended ? "bg-emerald-100 text-emerald-700" : "bg-red-50 text-red-500"
                  }`}
                >
                  {attended ? "Prisustvo evidentirano" : "Nema prisustva"}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
