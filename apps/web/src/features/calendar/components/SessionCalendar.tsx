import { useMemo, useState } from "react";
import { useNamespace } from "../../../i18n/useNamespace";
import { SessionType } from "../../../constants/SessionTypes";
import {
  toDateKey,
  startOfMonth,
  daysInMonth,
  weekdayMon,
  dateLocale,
} from "../../../utils/date";
import { DayCell, type DayCellSession } from "./DayCell";
import { CalendarHeader } from "./CalendarHeader";
import { CalendarDayDetail } from "./CalendarDayDetail";
import type { CalendarDay, MinimalSession, SessionCalendarProps } from "./types";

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
}: SessionCalendarProps<TSession>) {
  const { t } = useNamespace("calendar");
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selectedDay, setSelectedDay] = useState<CalendarDay<TSession> | null>(null);
  const [userHasSelected, setUserHasSelected] = useState(false);

  // Monday-first weekday headers in the active locale. The old hardcoded
  // WEEKDAYS array was Serbian-Latin only, so it never followed the UI
  // language (Latin "Pon/Uto" showed up in the Cyrillic and EN/FR/HU UIs).
  const weekdayLabels = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(dateLocale(), { weekday: "short" });
    // 2024-01-01 was a Monday.
    return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(2024, 0, 1 + i)));
  }, []);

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
    <section className="overflow-hidden rounded-2xl border border-border/60 bg-ink-200 shadow-sm">
      <div className="grid lg:grid-cols-[minmax(420px,0.95fr)_minmax(0,1.05fr)]">

        {/* Left: calendar grid */}
        <div className="min-w-0 border-b border-border/50 lg:border-b-0 lg:border-r">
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
            <div className="flex items-center justify-center px-4 py-12">
              <span className="text-xs text-txt-3">{t("shared.loading")}</span>
            </div>
          ) : (
            <div className="px-3 pb-3 pt-2 sm:px-4 sm:pb-4">
              <div className="mb-1 grid grid-cols-7">
                {weekdayLabels.map((w, i) => (
                  <div
                    key={w}
                    className={`py-1.5 text-center text-[11px] font-semibold ${
                      i >= 5 ? "text-txt-3" : "text-primary-500"
                    }`}
                  >
                    {w}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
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
        <div className="min-w-0 bg-ink-100/18">
          <CalendarDayDetail
            selectedDate={effectiveSelected?.date ?? null}
            sessions={effectiveSelected?.sessions ?? []}
            attendedSessionIds={attendedSessionIds}
            showAttendance={showAttendance}
          />
        </div>

      </div>
    </section>
  );
}
