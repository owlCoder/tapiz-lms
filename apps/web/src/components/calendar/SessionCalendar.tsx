// SessionCalendar — monthly grid showing which sessions were held on which dates.
// Works for both assistant (full session details) and student (own attendance).
import { useMemo, useState } from "react";
import type { Session } from "../../models/sessions/Session";
import type { MyAttendance } from "../../models/attendance/Attendance";
import { TypeBadge } from "../sessions/TypeBadge";
import { SessionType, TYPE_COLORS } from "../../constants/SessionTypes";
import { ChevronLeft, ChevronRight } from "../icons";

// ── helpers ────────────────────────────────────────────────────────────────────

function startOfMonth(y: number, m: number) {
  return new Date(y, m, 1);
}

function daysInMonth(y: number, m: number) {
  return new Date(y, m + 1, 0).getDate();
}

// Monday-first day-of-week (0 = Mon … 6 = Sun)
function weekdayMon(d: Date) {
  return (d.getDay() + 6) % 7;
}

const WEEKDAYS = ["Pon", "Uto", "Sri", "Čet", "Pet", "Sub", "Ned"];

const MONTH_NAMES = [
  "Januar","Februar","Mart","April","Maj","Jun",
  "Jul","Avgust","Septembar","Oktobar","Novembar","Decembar",
];

function toDateKey(d: Date) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

// ── types ──────────────────────────────────────────────────────────────────────

interface CalendarDay {
  date: Date;
  isCurrentMonth: boolean;
  sessions: Session[];
  attended: boolean; // student view
}

interface Props {
  /** Pass sessions for assistant view (or null for student view). */
  sessions?: Session[];
  /** Pass myAttendances for student view (or null for assistant view). */
  myAttendances?: MyAttendance[];
  /** If true, attendance markers are shown on days. */
  showAttendance?: boolean;
}

// ── sub-components ─────────────────────────────────────────────────────────────

function DayCell({
  day,
  showAttendance,
  onSelect,
}: {
  day: CalendarDay;
  showAttendance: boolean;
  onSelect: (d: CalendarDay) => void;
}) {
  const hasSessions = day.sessions.length > 0;
  const isToday = toDateKey(day.date) === toDateKey(new Date());

  return (
    <button
      onClick={() => hasSessions && onSelect(day)}
      disabled={!hasSessions}
      className={[
        "relative min-h-[56px] p-1 rounded-xl text-left transition-all",
        day.isCurrentMonth ? "bg-white" : "bg-gray-50",
        hasSessions ? "hover:shadow-sm hover:ring-1 hover:ring-primary-200 cursor-pointer" : "cursor-default",
        isToday ? "ring-2 ring-primary-400" : "",
      ].join(" ")}
    >
      {/* Date number */}
      <span
        className={[
          "text-xs font-semibold block mb-0.5",
          isToday ? "text-primary-700" : day.isCurrentMonth ? "text-gray-600" : "text-gray-300",
        ].join(" ")}
      >
        {day.date.getDate()}
      </span>

      {/* Session dots / badges */}
      {hasSessions && (
        <div className="flex flex-col gap-0.5">
          {day.sessions.slice(0, 2).map((s) => {
            const colorCls = TYPE_COLORS[s.sessionType as SessionType] ?? "bg-gray-100 text-gray-600";
            const attended = showAttendance ? day.attended : null;
            return (
              <span
                key={s.id}
                className={[
                  "block text-[10px] font-medium px-1 rounded leading-tight truncate",
                  colorCls,
                  attended === false ? "opacity-50 line-through" : "",
                ].join(" ")}
              >
                T{s.sessionNumber}
              </span>
            );
          })}
          {day.sessions.length > 2 && (
            <span className="text-[9px] text-gray-400 px-1">+{day.sessions.length - 2}</span>
          )}
        </div>
      )}

      {/* Attendance dot (student view) */}
      {showAttendance && hasSessions && (
        <span
          className={[
            "absolute top-1 right-1 w-2 h-2 rounded-full",
            day.attended ? "bg-emerald-400" : "bg-red-300",
          ].join(" ")}
        />
      )}
    </button>
  );
}

// ── main component ─────────────────────────────────────────────────────────────

export function SessionCalendar({ sessions = [], myAttendances = [], showAttendance = false }: Props) {
  const today = new Date();
  const [year, setYear]   = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selected, setSelected] = useState<CalendarDay | null>(null);

  // Build a map from "YYYY-M-D" → sessions that took place that day
  const sessionsByDay = useMemo(() => {
    const map = new Map<string, Session[]>();
    for (const s of sessions) {
      const d = new Date(s.createdAt);
      const k = toDateKey(d);
      const list = map.get(k) ?? [];
      list.push(s);
      map.set(k, list);
    }
    return map;
  }, [sessions]);

  // Build a set of session IDs the student attended
  const attendedSessionIds = useMemo(
    () => new Set(myAttendances.map((a) => a.session.id)),
    [myAttendances],
  );

  // Build the grid: leading empty cells + days of month
  const days: CalendarDay[] = useMemo(() => {
    const firstDay  = startOfMonth(year, month);
    const numDays   = daysInMonth(year, month);
    const leadCells = weekdayMon(firstDay); // 0–6

    const result: CalendarDay[] = [];

    // Previous month tail
    for (let i = leadCells - 1; i >= 0; i--) {
      const d = new Date(year, month, -i);
      result.push({ date: d, isCurrentMonth: false, sessions: sessionsByDay.get(toDateKey(d)) ?? [], attended: false });
    }

    // Current month
    for (let day = 1; day <= numDays; day++) {
      const d   = new Date(year, month, day);
      const key = toDateKey(d);
      const daySessions = sessionsByDay.get(key) ?? [];
      const attended = daySessions.some((s) => attendedSessionIds.has(s.id));
      result.push({ date: d, isCurrentMonth: true, sessions: daySessions, attended });
    }

    // Next month fill to complete last row
    const trailing = (7 - (result.length % 7)) % 7;
    for (let i = 1; i <= trailing; i++) {
      const d = new Date(year, month + 1, i);
      result.push({ date: d, isCurrentMonth: false, sessions: sessionsByDay.get(toDateKey(d)) ?? [], attended: false });
    }

    return result;
  }, [year, month, sessionsByDay, attendedSessionIds]);

  const prevMonth = () => {
    if (month === 0) { setMonth(11); setYear(y => y - 1); }
    else setMonth(m => m - 1);
    setSelected(null);
  };

  const nextMonth = () => {
    if (month === 11) { setMonth(0); setYear(y => y + 1); }
    else setMonth(m => m + 1);
    setSelected(null);
  };

  const sessionCountThisMonth = days
    .filter((d) => d.isCurrentMonth)
    .reduce((acc, d) => acc + d.sessions.length, 0);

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

      {/* Week-day headers */}
      <div className="grid grid-cols-7 gap-1">
        {WEEKDAYS.map((w) => (
          <div key={w} className="text-center text-[10px] font-semibold text-gray-400 py-1">
            {w}
          </div>
        ))}
      </div>

      {/* Day grid */}
      <div className="grid grid-cols-7 gap-1">
        {days.map((day, i) => (
          <DayCell
            key={i}
            day={day}
            showAttendance={showAttendance}
            onSelect={setSelected}
          />
        ))}
      </div>

      {/* Legend */}
      {showAttendance && (
        <div className="flex items-center gap-4 pt-1 border-t border-gray-100">
          <span className="flex items-center gap-1.5 text-xs text-gray-500">
            <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
            Prisutan
          </span>
          <span className="flex items-center gap-1.5 text-xs text-gray-500">
            <span className="w-2 h-2 rounded-full bg-red-300 inline-block" />
            Odsutan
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
            {selected.date.toLocaleDateString("sr-RS", { day: "2-digit", month: "long", year: "numeric" })}
          </p>
          {selected.sessions.map((s) => {
            const attended = attendedSessionIds.has(s.id);
            return (
              <div
                key={s.id}
                className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 bg-gray-50"
              >
                <TypeBadge type={s.sessionType as SessionType} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900">
                    Termin #{s.sessionNumber}
                  </p>
                  <p className="text-xs text-gray-400">
                    {new Date(s.createdAt).toLocaleTimeString("sr-RS", { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
                {showAttendance && (
                  <span
                    className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                      attended ? "bg-emerald-100 text-emerald-700" : "bg-red-50 text-red-500"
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
