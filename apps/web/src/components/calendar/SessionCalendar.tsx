// components/calendar/SessionCalendar.tsx
import { useMemo, useState } from "react";
import type { MyAttendance } from "../../models/attendance/Attendance";
import { TypeBadge } from "../sessions/TypeBadge";
import { SessionType } from "../../constants/SessionTypes";
import { ChevronLeft, ChevronRight } from "../icons";
import { toDateKey, startOfMonth, daysInMonth, weekdayMon, MONTH_NAMES, WEEKDAYS } from "../../helpers/dateTimeHelpers";
import { DayCell, type DayCellSession } from "./DayCell";

export interface MinimalSession {
  id: number;
  sessionNumber: number;
  sessionType: string;
  createdAt: string | Date; // used for date grouping
}

interface CalendarDay<TSession extends MinimalSession> {
  date: Date;
  isCurrentMonth: boolean;
  sessions: TSession[];
  attended: boolean; // whether the student attended any session on this day (only relevant if showAttendance=true)
}

interface Props<TSession extends MinimalSession> {
  /** List of sessions (full Session or MinimalSession) */
  sessions: TSession[];
  /** Student's attendance records – used to mark attended/missed sessions */
  myAttendances?: MyAttendance[];
  /** If true, shows attendance indicators (dots, legend, and status badges) */
  showAttendance?: boolean;
}

export function SessionCalendar<TSession extends MinimalSession>({
  sessions,
  myAttendances = [],
  showAttendance = false,
}: Props<TSession>) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selected, setSelected] = useState<CalendarDay<TSession> | null>(null);

  // Build a map of session IDs that the student attended
  const attendedSessionIds = useMemo(
    () => new Set(myAttendances.map((a) => a.session.id)),
    [myAttendances]
  );

  // Group sessions by date using their createdAt field
  const sessionsByDay = useMemo(() => {
    const map = new Map<string, TSession[]>();
    for (const s of sessions) {
      const d = new Date(s.createdAt);
      const key = toDateKey(d);
      const list = map.get(key) ?? [];
      list.push(s);
      map.set(key, list);
    }
    return map;
  }, [sessions]);

  // Build the calendar grid (42 cells: 6 rows × 7 days)
  const days: CalendarDay<TSession>[] = useMemo(() => {
    const firstDay = startOfMonth(year, month);
    const numDays = daysInMonth(year, month);
    const leadCells = weekdayMon(firstDay); // 0 = Monday ... 6 = Sunday

    const result: CalendarDay<TSession>[] = [];

    // Previous month's trailing days
    for (let i = leadCells - 1; i >= 0; i--) {
      const d = new Date(year, month, -i);
      const key = toDateKey(d);
      const daySessions = sessionsByDay.get(key) ?? [];
      const attended = daySessions.some((s) => attendedSessionIds.has(s.id));
      result.push({
        date: d,
        isCurrentMonth: false,
        sessions: daySessions,
        attended,
      });
    }

    // Current month
    for (let day = 1; day <= numDays; day++) {
      const d = new Date(year, month, day);
      const key = toDateKey(d);
      const daySessions = sessionsByDay.get(key) ?? [];
      const attended = daySessions.some((s) => attendedSessionIds.has(s.id));
      result.push({
        date: d,
        isCurrentMonth: true,
        sessions: daySessions,
        attended,
      });
    }

    // Next month's leading days to complete the grid
    const trailing = (7 - (result.length % 7)) % 7;
    for (let i = 1; i <= trailing; i++) {
      const d = new Date(year, month + 1, i);
      const key = toDateKey(d);
      const daySessions = sessionsByDay.get(key) ?? [];
      const attended = daySessions.some((s) => attendedSessionIds.has(s.id));
      result.push({
        date: d,
        isCurrentMonth: false,
        sessions: daySessions,
        attended,
      });
    }

    return result;
  }, [year, month, sessionsByDay, attendedSessionIds]);

  const sessionCountThisMonth = days
    .filter((d) => d.isCurrentMonth)
    .reduce((acc, d) => acc + d.sessions.length, 0);

  const prevMonth = () => {
    if (month === 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
    setSelected(null);
  };

  const nextMonth = () => {
    if (month === 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
    setSelected(null);
  };

  // Convert a day's sessions to the format expected by DayCell
  const toDayCellSessions = (daySessions: TSession[]): DayCellSession[] =>
    daySessions.map((s) => ({
      id: s.id,
      sessionNumber: s.sessionNumber,
      sessionType: s.sessionType as SessionType,
      attended: showAttendance ? attendedSessionIds.has(s.id) : undefined,
    }));

  return (
    <div className="card space-y-4">
      {/* Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={prevMonth}
          className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100 transition-colors"
        >
          <ChevronLeft size={16} className="text-gray-500" />
        </button>

        <div className="text-center">
          <p className="text-sm font-semibold text-gray-900">
            {MONTH_NAMES[month]} {year}
          </p>
          <p className="text-xs text-gray-400">
            {sessionCountThisMonth === 0
              ? "Nema termina"
              : `${sessionCountThisMonth} ${sessionCountThisMonth === 1 ? "termin" : "termina"}`}
          </p>
        </div>

        <button
          onClick={nextMonth}
          className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100 transition-colors"
        >
          <ChevronRight size={16} className="text-gray-500" />
        </button>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 gap-1">
        {WEEKDAYS.map((w) => (
          <div
            key={w}
            className="text-center text-[10px] font-semibold text-gray-400 py-1"
          >
            {w}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-1">
        {days.map((day, idx) => (
          <DayCell
            key={idx}
            date={day.date}
            isCurrentMonth={day.isCurrentMonth}
            sessions={toDayCellSessions(day.sessions)}
            onSelect={(date) => {
              const originalDay = days.find((d) => toDateKey(d.date) === toDateKey(date));
              if (originalDay) setSelected(originalDay);
            }}
            attendanceMode={showAttendance ? "dot" : "none"}
            maxSessionsPreview={2}
          />
        ))}
      </div>

      {/* Legend (only when attendance is shown) */}
      {showAttendance && (
        <div className="flex items-center gap-4 pt-1 border-t border-gray-100">
          <span className="flex items-center gap-1.5 text-xs text-gray-500">
            <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
            Prisutan (barem jedan termin)
          </span>
          <span className="flex items-center gap-1.5 text-xs text-gray-500">
            <span className="w-2 h-2 rounded-full bg-red-300 inline-block" />
            Odsutan (nijedan termin)
          </span>
        </div>
      )}

      {/* Selected day detail panel */}
      {selected && (
        <div
          className="border-t border-gray-100 pt-4 space-y-2"
          style={{ animation: "var(--animate-fade-in-up)" }}
        >
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
            {selected.date.toLocaleDateString("sr-RS", {
              day: "2-digit",
              month: "long",
              year: "numeric",
            })}
          </p>
          {selected.sessions.map((session) => {
            const attended = attendedSessionIds.has(session.id);
            return (
              <div
                key={session.id}
                className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 bg-gray-50"
              >
                <TypeBadge type={session.sessionType as SessionType} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900">
                    Termin #{session.sessionNumber}
                  </p>
                  <p className="text-xs text-gray-400">
                    {new Date(session.createdAt).toLocaleTimeString("sr-RS", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
                {showAttendance && (
                  <span
                    className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                      attended
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-red-50 text-red-500"
                    }`}
                  >
                    {attended ? "Prisutan" : "Odsutan"}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}