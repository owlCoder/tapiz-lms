// components/calendar/SessionCalendar.tsx
import { useMemo, useState } from "react";
import type { MyAttendance } from "../../models/attendance/Attendance";
import { TypeBadge } from "../sessions/TypeBadge";
import { SessionType } from "../../constants/SessionTypes";
import { ChevronLeft, ChevronRight, Calendar } from "../icons";
import {
  toDateKey,
  startOfMonth,
  daysInMonth,
  weekdayMon,
  MONTH_NAMES,
  WEEKDAYS,
} from "../../helpers/dateTimeHelpers";
import { DayCell, type DayCellSession } from "./DayCell";

export interface MinimalSession {
  id: number;
  sessionNumber: number;
  sessionType: string;
  createdAt: string | Date;
  subjectName?: string;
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
  loading?: boolean;
}

const TYPE_DOT_LEGEND: Record<SessionType, string> = {
  Predavanja: "bg-emerald-500",
  "Računarske vežbe": "bg-primary-500",
  "Auditorne vežbe": "bg-violet-500",
  "Labaratorijske vežbe": "bg-amber-500",
};

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

const today = new Date();


export function SessionCalendar<TSession extends MinimalSession>({
  sessions,
  myAttendances = [],
  showAttendance = false,
  loading = false,
}: Props<TSession>) {
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selectedDay, setSelectedDay] = useState<CalendarDay<TSession> | null>(null);
  const [userHasSelected, setUserHasSelected] = useState(false);

  const attendedSessionIds = useMemo(
    () => new Set(myAttendances.map((a) => a.session.id)),
    [myAttendances]
  );

  const sessionsByDay = useMemo(() => {
    const map = new Map<string, TSession[]>();
    for (const s of sessions) {
      const key = toDateKey(new Date(s.createdAt));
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
      const daySessions = sessionsByDay.get(toDateKey(d)) ?? [];
      result.push({
        date: d,
        isCurrentMonth: false,
        sessions: daySessions,
        attended: daySessions.some((s) => attendedSessionIds.has(s.id)),
      });
    }
    for (let day = 1; day <= numDays; day++) {
      const d = new Date(year, month, day);
      const daySessions = sessionsByDay.get(toDateKey(d)) ?? [];
      result.push({
        date: d,
        isCurrentMonth: true,
        sessions: daySessions,
        attended: daySessions.some((s) => attendedSessionIds.has(s.id)),
      });
    }
    const trailing = (7 - (result.length % 7)) % 7;
    for (let i = 1; i <= trailing; i++) {
      const d = new Date(year, month + 1, i);
      const daySessions = sessionsByDay.get(toDateKey(d)) ?? [];
      result.push({
        date: d,
        isCurrentMonth: false,
        sessions: daySessions,
        attended: daySessions.some((s) => attendedSessionIds.has(s.id)),
      });
    }
    return result;
  }, [year, month, sessionsByDay, attendedSessionIds]);

  const todayCell = useMemo(
    () => days.find((d) => d.isCurrentMonth && isSameDay(d.date, today)) ?? null,
    [days]
  );
  const autoSelected = todayCell?.sessions.length ? todayCell : null;
  const effectiveSelected = userHasSelected ? selectedDay : (autoSelected ?? null);

  const sessionCountThisMonth = useMemo(
    () =>
      days
        .filter((d) => d.isCurrentMonth)
        .reduce((acc, d) => acc + d.sessions.length, 0),
    [days]
  );

  const typesThisMonth = useMemo(() => {
    const types = new Set<SessionType>();
    days
      .filter((d) => d.isCurrentMonth)
      .forEach((d) => d.sessions.forEach((s) => types.add(s.sessionType as SessionType)));
    return Array.from(types);
  }, [days]);

  const prevMonth = () => {
    setSelectedDay(null);
    setUserHasSelected(false);
    if (month === 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    setSelectedDay(null);
    setUserHasSelected(false);
    if (month === 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    setSelectedDay(null);
    setUserHasSelected(false);
    setYear(today.getFullYear());
    setMonth(today.getMonth());
  };

  const isCurrentMonthView =
    year === today.getFullYear() && month === today.getMonth();

  const toDayCellSessions = (daySessions: TSession[]): DayCellSession[] =>
    daySessions.map((s) => ({
      id: s.id,
      sessionNumber: s.sessionNumber,
      sessionType: s.sessionType as SessionType,
      attended: showAttendance ? attendedSessionIds.has(s.id) : undefined,
    }));

  const handleDaySelect = (date: Date) => {
    const day = days.find((d) => isSameDay(d.date, date));
    if (day) {
      if (selectedDay && isSameDay(selectedDay.date, date)) {
        setSelectedDay(null);
        setUserHasSelected(false);
      } else {
        setSelectedDay(day);
        setUserHasSelected(true);
      }
    }
  };

  return (
    <div className="card overflow-hidden p-0">
      <div className="flex flex-col md:flex-row md:divide-x md:divide-gray-100">

        {/* ── Left: calendar grid ── */}
        <div className="md:w-2/5 min-w-0 border-r border-gray-300">

          {/* Header */}
          <div className="px-4 pt-4 pb-3 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-baseline gap-2">
                <h2 className="text-base font-bold text-gray-900 tracking-tight">
                  {MONTH_NAMES[month]}
                </h2>
                <span className="text-xs font-medium text-gray-400">{year}</span>
              </div>
              <div className="flex items-center gap-1">
                {!isCurrentMonthView && (
                  <button
                    onClick={goToday}
                    className="text-xs font-medium text-primary-600 hover:text-primary-700 px-2 py-1 rounded-lg hover:bg-primary-50 transition-colors mr-1"
                  >
                    Danas
                  </button>
                )}
                <button
                  onClick={prevMonth}
                  className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-gray-100 transition-colors text-gray-500 hover:text-gray-700"
                >
                  <ChevronLeft size={13} />
                </button>
                <button
                  onClick={nextMonth}
                  className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-gray-100 transition-colors text-gray-500 hover:text-gray-700"
                >
                  <ChevronRight size={13} />
                </button>
              </div>
            </div>

            {/* Count + type legend */}
            <div className="flex items-center gap-3 mt-1.5 flex-wrap">
              <span className="text-xs text-gray-400">
                {loading
                  ? "Učitavanje..."
                  : sessionCountThisMonth === 0
                    ? "Nema termina ovog meseca"
                    : `${sessionCountThisMonth} ${sessionCountThisMonth === 1 ? "termin" : "termina"}`}
              </span>
              {!loading && typesThisMonth.length > 0 && (
                <div className="flex items-center gap-2 flex-wrap">
                  {typesThisMonth.map((t) => (
                    <span key={t} className="flex items-center gap-1 text-xs text-gray-500">
                      <span className={`w-1.5 h-1.5 rounded-full ${TYPE_DOT_LEGEND[t] ?? "bg-gray-400"}`} />
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {showAttendance && (
              <div className="flex items-center gap-4 mt-2">
                <span className="flex items-center gap-1.5 text-xs text-gray-500">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  Prisutan
                </span>
                <span className="flex items-center gap-1.5 text-xs text-gray-500">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                  Odsutan
                </span>
              </div>
            )}
          </div>

          {/* Grid */}
          {loading ? (
            <div className="px-3 py-10 flex items-center justify-center">
              <span className="text-xs text-gray-400">Učitavanje termina...</span>
            </div>
          ) : (
            <div className="px-2 pt-2 pb-1.5">
              {/* Weekday headers */}
              <div className="grid grid-cols-7 mb-0.5">
                {WEEKDAYS.map((w, i) => (
                  <div
                    key={w}
                    className={`text-center text-[9px] font-semibold py-1 uppercase tracking-wider ${i >= 5 ? "text-gray-400" : "text-primary-500"
                      }`}
                  >
                    {w}
                  </div>
                ))}
              </div>
              {/* Day cells */}
              <div className="grid grid-cols-7 gap-px">
                {days.map((day, idx) => (
                  <DayCell
                    key={idx}
                    date={day.date}
                    isCurrentMonth={day.isCurrentMonth}
                    sessions={toDayCellSessions(day.sessions)}
                    onSelect={handleDaySelect}
                    attendanceMode={showAttendance ? "dot" : "none"}
                    maxSessionsPreview={3}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Right: detail panel ── */}
        <div className="md:w-3/5 shrink-0">
          {effectiveSelected && effectiveSelected.sessions.length > 0 ? (
            <div className="p-4 h-full">
              {/* Date heading */}
              <div className="mb-3">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  {effectiveSelected.date.toLocaleDateString("sr-Latn-RS", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </p>
              </div>

              {/* Session cards – now a responsive grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {effectiveSelected.sessions.map((session) => {
                  const attended = attendedSessionIds.has(session.id);
                  return (
                    <div
                      key={session.id}
                      className="rounded-xl border border-gray-300 bg-gray-50 p-3 space-y-2"
                    >
                      {/* card content (unchanged) */}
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
                          className={`inline-block text-xs font-medium px-2.5 py-0.5 rounded-md ${attended
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-red-50 text-red-500"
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
          ) : (
            <div className="p-4 h-full flex items-center justify-center text-center">
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center mx-auto">
                  <Calendar size={18} className="text-gray-400" />
                </div>
                <p className="text-sm text-gray-400">Nema odabranog datuma</p>
                <p className="text-xs text-gray-300">Kliknite na datum sa terminima</p>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}