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
  createdAt: string | Date;
}

interface CalendarDay<TSession extends MinimalSession> {
  date: Date;
  isCurrentMonth: boolean;
  sessions: TSession[];
  attended: boolean;
}

interface Props<TSession extends MinimalSession> {
  sessions: TSession[];
  myAttendances?: MyAttendance[];
  showAttendance?: boolean;
}

// Dot legend colors matching TYPE_DOT in DayCell
const TYPE_DOT_LEGEND: Record<SessionType, string> = {
  Predavanja: "bg-emerald-500",
  "Računarske vežbe": "bg-primary-500",
  "Auditorne vežbe": "bg-violet-500",
  "Labaratorijske vežbe": "bg-amber-500",
};

export function SessionCalendar<TSession extends MinimalSession>({
  sessions,
  myAttendances = [],
  showAttendance = false,
}: Props<TSession>) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selected, setSelected] = useState<CalendarDay<TSession> | null>(null);

  const attendedSessionIds = useMemo(
    () => new Set(myAttendances.map((a) => a.session.id)),
    [myAttendances]
  );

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

  const days: CalendarDay<TSession>[] = useMemo(() => {
    const firstDay = startOfMonth(year, month);
    const numDays = daysInMonth(year, month);
    const leadCells = weekdayMon(firstDay);
    const result: CalendarDay<TSession>[] = [];

    for (let i = leadCells - 1; i >= 0; i--) {
      const d = new Date(year, month, -i);
      const key = toDateKey(d);
      const daySessions = sessionsByDay.get(key) ?? [];
      result.push({ date: d, isCurrentMonth: false, sessions: daySessions, attended: daySessions.some((s) => attendedSessionIds.has(s.id)) });
    }
    for (let day = 1; day <= numDays; day++) {
      const d = new Date(year, month, day);
      const key = toDateKey(d);
      const daySessions = sessionsByDay.get(key) ?? [];
      result.push({ date: d, isCurrentMonth: true, sessions: daySessions, attended: daySessions.some((s) => attendedSessionIds.has(s.id)) });
    }
    const trailing = (7 - (result.length % 7)) % 7;
    for (let i = 1; i <= trailing; i++) {
      const d = new Date(year, month + 1, i);
      const key = toDateKey(d);
      const daySessions = sessionsByDay.get(key) ?? [];
      result.push({ date: d, isCurrentMonth: false, sessions: daySessions, attended: daySessions.some((s) => attendedSessionIds.has(s.id)) });
    }
    return result;
  }, [year, month, sessionsByDay, attendedSessionIds]);

  const sessionCountThisMonth = days
    .filter((d) => d.isCurrentMonth)
    .reduce((acc, d) => acc + d.sessions.length, 0);

  // Unique session types present this month (for legend)
  const typesThisMonth = useMemo(() => {
    const types = new Set<SessionType>();
    days.filter((d) => d.isCurrentMonth).forEach((d) =>
      d.sessions.forEach((s) => types.add(s.sessionType as SessionType))
    );
    return Array.from(types);
  }, [days]);

  const prevMonth = () => {
    setSelected(null);
    if (month === 0) { setMonth(11); setYear((y) => y - 1); }
    else setMonth((m) => m - 1);
  };
  const nextMonth = () => {
    setSelected(null);
    if (month === 11) { setMonth(0); setYear((y) => y + 1); }
    else setMonth((m) => m + 1);
  };
  const goToday = () => {
    setSelected(null);
    setYear(today.getFullYear());
    setMonth(today.getMonth());
  };

  const isCurrentMonthView = year === today.getFullYear() && month === today.getMonth();

  const toDayCellSessions = (daySessions: TSession[]): DayCellSession[] =>
    daySessions.map((s) => ({
      id: s.id,
      sessionNumber: s.sessionNumber,
      sessionType: s.sessionType as SessionType,
      attended: showAttendance ? attendedSessionIds.has(s.id) : undefined,
    }));

  return (
    <div className="card overflow-hidden p-0 ">
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="px-5 pt-5 pb-4 border-b border-gray-100">
        <div className="flex items-center justify-between">
          {/* Month + year */}
          <div className="flex items-baseline gap-2">
            <h2 className="text-lg font-bold text-gray-900 tracking-tight">
              {MONTH_NAMES[month]}
            </h2>
            <span className="text-sm font-medium text-gray-400">{year}</span>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-1">
            {!isCurrentMonthView && (
              <button
                onClick={goToday}
                className="text-xs font-medium text-primary-600 hover:text-primary-700 px-2.5 py-1.5 rounded-lg hover:bg-primary-50 transition-colors mr-1"
              >
                Danas
              </button>
            )}
            <button
              onClick={prevMonth}
              className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100 transition-colors text-gray-500 hover:text-gray-700"
            >
              <ChevronLeft size={15} />
            </button>
            <button
              onClick={nextMonth}
              className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100 transition-colors text-gray-500 hover:text-gray-700"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>

        {/* Session count + type legend */}
        <div className="flex items-center gap-3 mt-2 flex-wrap">
          <span className="text-xs text-gray-400">
            {sessionCountThisMonth === 0
              ? "Nema termina ovog meseca"
              : `${sessionCountThisMonth} ${sessionCountThisMonth === 1 ? "termin" : "termina"}`}
          </span>
          {typesThisMonth.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              {typesThisMonth.map((t) => (
                <span key={t} className="flex items-center gap-1 text-xs text-gray-500">
                  <span className={`w-2 h-2 rounded-full ${TYPE_DOT_LEGEND[t] ?? "bg-gray-400"}`} />
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Attendance legend */}
        {showAttendance && (
          <div className="flex items-center gap-4 mt-2">
            <span className="flex items-center gap-1.5 text-xs text-gray-500">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              Prisutan
            </span>
            <span className="flex items-center gap-1.5 text-xs text-gray-500">
              <span className="w-2 h-2 rounded-full bg-red-400" />
              Odsutan
            </span>
          </div>
        )}
      </div>

      {/* ── Grid ────────────────────────────────────────────────────────────── */}
      <div className="px-3 pt-3 pb-2">
        {/* Weekday headers */}
        <div className="grid grid-cols-7 mb-1">
          {WEEKDAYS.map((w, i) => (
            <div
              key={w}
              className={`text-center text-[10px] font-semibold py-1.5 uppercase tracking-wider ${i >= 5 ? "text-gray-400" : "text-primary-500"
                }`}
            >
              {w}
            </div>
          ))}
        </div>

        {/* Day cells */}
        <div className="grid grid-cols-7 gap-0.5">
          {days.map((day, idx) => (
            <DayCell
              key={idx}
              date={day.date}
              isCurrentMonth={day.isCurrentMonth}
              sessions={toDayCellSessions(day.sessions)}
              onSelect={(date) => {
                const originalDay = days.find((d) => toDateKey(d.date) === toDateKey(date));
                if (originalDay) {
                  setSelected((prev) =>
                    prev && toDateKey(prev.date) === toDateKey(date) ? null : originalDay
                  );
                }
              }}
              attendanceMode={showAttendance ? "dot" : "none"}
              maxSessionsPreview={3}
            />
          ))}
        </div>
      </div>

      {/* ── Selected day detail ──────────────────────────────────────────────── */}
      {selected && selected.sessions.length > 0 && (
        <div
          className="mx-3 mb-4 rounded-2xl border border-primary-50 bg-primary-50/60 overflow-hidden"
          style={{ animation: "var(--animate-fade-in-up)" }}
        >
          {/* Date header */}
          <div className="px-4 py-3 border-b border-primary-50 flex items-center justify-between">
            <p className="text-xs font-semibold text-gray-700">
              {selected.date.toLocaleDateString("sr-Latn-RS", {
                weekday: "short",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
            <span className="text-xs text-gray-400">
              {selected.sessions.length}{" "}
              {selected.sessions.length === 1 ? "termin" : "termina"}
            </span>
          </div>

          {/* Sessions */}
          <div className="divide-y divide-primary-50">
            {selected.sessions.map((session) => {
              const attended = attendedSessionIds.has(session.id);
              return (
                <div
                  key={session.id}
                  className="grid grid-cols-3 gap-x-4 items-center px-4 py-3"
                >
                  <div className="flex-1 min-w-0">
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

                  <div className="flex-1 min-w-0">
                    <TypeBadge type={session.sessionType as SessionType} />
                  </div>
                  {showAttendance && (

                    <div className="flex-1 min-w-0">
                      <span
                        className={`text-xs font-medium px-2.5 py-0.5 rounded-md ${attended
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-red-50 text-red-500"
                          }`}
                      >
                        {attended ? "Prisustvo" : "Odsustvo"}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}