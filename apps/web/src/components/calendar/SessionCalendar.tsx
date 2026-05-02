// components/calendar/SessionCalendar.tsx
import { useMemo, useState } from "react";
import type { MyAttendance } from "../../models/attendance/Attendance";
import { SessionType } from "../../constants/SessionTypes";
import {
  toDateKey,
  startOfMonth,
  daysInMonth,
  weekdayMon,
  WEEKDAYS,
} from "../../utils/date";
import { DayCell, type DayCellSession } from "./DayCell";
import { CalendarHeader } from "./CalendarHeader";
import { CalendarDayDetail } from "./CalendarDayDetail";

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
      result.push({ date: d, isCurrentMonth: false, sessions: daySessions, attended: daySessions.some((s) => attendedSessionIds.has(s.id)) });
    }
    for (let day = 1; day <= numDays; day++) {
      const d = new Date(year, month, day);
      const daySessions = sessionsByDay.get(toDateKey(d)) ?? [];
      result.push({ date: d, isCurrentMonth: true, sessions: daySessions, attended: daySessions.some((s) => attendedSessionIds.has(s.id)) });
    }
    const trailing = (7 - (result.length % 7)) % 7;
    for (let i = 1; i <= trailing; i++) {
      const d = new Date(year, month + 1, i);
      const daySessions = sessionsByDay.get(toDateKey(d)) ?? [];
      result.push({ date: d, isCurrentMonth: false, sessions: daySessions, attended: daySessions.some((s) => attendedSessionIds.has(s.id)) });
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
    () => days.filter((d) => d.isCurrentMonth).reduce((acc, d) => acc + d.sessions.length, 0),
    [days]
  );

  const typesThisMonth = useMemo(() => {
    const types = new Set<SessionType>();
    days.filter((d) => d.isCurrentMonth).forEach((d) =>
      d.sessions.forEach((s) => types.add(s.sessionType as SessionType))
    );
    return Array.from(types);
  }, [days]);

  const resetSelection = () => { setSelectedDay(null); setUserHasSelected(false); };

  const prevMonth = () => {
    resetSelection();
    if (month === 0) { setMonth(11); setYear((y) => y - 1); }
    else setMonth((m) => m - 1);
  };

  const nextMonth = () => {
    resetSelection();
    if (month === 11) { setMonth(0); setYear((y) => y + 1); }
    else setMonth((m) => m + 1);
  };

  const goToday = () => {
    resetSelection();
    setYear(today.getFullYear());
    setMonth(today.getMonth());
  };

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

        {/* Left: calendar grid */}
        <div className="md:w-2/5 min-w-0 border-r border-gray-300">
          <CalendarHeader
            year={year}
            month={month}
            sessionCount={sessionCountThisMonth}
            typesThisMonth={typesThisMonth}
            showAttendance={showAttendance}
            loading={loading}
            isCurrentMonthView={year === today.getFullYear() && month === today.getMonth()}
            onPrev={prevMonth}
            onNext={nextMonth}
            onGoToday={goToday}
          />

          {loading ? (
            <div className="px-3 py-10 flex items-center justify-center">
              <span className="text-xs text-gray-400">Učitavanje termina...</span>
            </div>
          ) : (
            <div className="px-2 pt-2 pb-1.5">
              <div className="grid grid-cols-7 mb-0.5">
                {WEEKDAYS.map((w, i) => (
                  <div
                    key={w}
                    className={`text-center text-[9px] font-semibold py-1 uppercase tracking-wider ${
                      i >= 5 ? "text-gray-400" : "text-primary-500"
                    }`}
                  >
                    {w}
                  </div>
                ))}
              </div>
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

        {/* Right: detail panel */}
        <div className="md:w-3/5 shrink-0">
          <CalendarDayDetail
            selectedDate={effectiveSelected?.date ?? null}
            sessions={effectiveSelected?.sessions ?? []}
            attendedSessionIds={attendedSessionIds}
            showAttendance={showAttendance}
          />
        </div>

      </div>
    </div>
  );
}
