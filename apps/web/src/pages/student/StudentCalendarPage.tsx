// Student calendar page — shows attended/missed sessions by month.
import { useState } from "react";
import Layout from "../../components/layout/UILayout";
import { PageHeader } from "../../components/shared/PageHeader";
import { SubjectSelector } from "../../components/ui/forms/SubjectSelector";
import { SkeletonTable } from "../../components/ui/feedback/Skeleton";
import { EmptyState } from "../../components/shared/EmptyState";
import { Calendar } from "../../components/icons";
import { TypeBadge } from "../../components/sessions/TypeBadge";
import { SessionType, TYPE_COLORS } from "../../constants/SessionTypes";
import { ChevronLeft, ChevronRight } from "../../components/icons";
import { useMyAttendance, useSessions } from "../../hooks/useQueries";
import type { MyAttendance } from "../../models/attendance/Attendance";
import type { Session } from "../../models/sessions/Session";

// ── calendar helpers ───────────────────────────────────────────────────────────

const WEEKDAYS = ["Pon", "Uto", "Sri", "Čet", "Pet", "Sub", "Ned"];
const MONTHS   = ["Januar","Februar","Mart","April","Maj","Jun","Jul","Avgust","Septembar","Oktobar","Novembar","Decembar"];

function weekdayMon(d: Date) { return (d.getDay() + 6) % 7; }
function daysInMonth(y: number, m: number) { return new Date(y, m + 1, 0).getDate(); }
function toKey(d: Date) { return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; }

interface DayData {
  date: Date;
  isCurrent: boolean;
  sessions: Session[];        // all sessions that day
  attendedIds: Set<number>;  // sessions the student was present for
}

function buildGrid(
  year: number,
  month: number,
  sessionsByKey: Map<string, Session[]>,
  attendedSessionIds: Set<number>,
): DayData[] {
  const first   = new Date(year, month, 1);
  const numDays = daysInMonth(year, month);
  const lead    = weekdayMon(first);
  const result: DayData[] = [];

  for (let i = lead - 1; i >= 0; i--) {
    const d = new Date(year, month, -i);
    result.push({ date: d, isCurrent: false, sessions: sessionsByKey.get(toKey(d)) ?? [], attendedIds: attendedSessionIds });
  }
  for (let day = 1; day <= numDays; day++) {
    const d = new Date(year, month, day);
    result.push({ date: d, isCurrent: true, sessions: sessionsByKey.get(toKey(d)) ?? [], attendedIds: attendedSessionIds });
  }
  const trailing = (7 - (result.length % 7)) % 7;
  for (let i = 1; i <= trailing; i++) {
    const d = new Date(year, month + 1, i);
    result.push({ date: d, isCurrent: false, sessions: sessionsByKey.get(toKey(d)) ?? [], attendedIds: attendedSessionIds });
  }
  return result;
}

// ── DayCell ────────────────────────────────────────────────────────────────────

function DayCell({ day, onSelect }: { day: DayData; onSelect: (d: DayData) => void }) {
  const has    = day.sessions.length > 0;
  const isToday = toKey(day.date) === toKey(new Date());
  const anyAttended = day.sessions.some((s) => day.attendedIds.has(s.id));
  const allAttended = has && day.sessions.every((s) => day.attendedIds.has(s.id));

  return (
    <button
      onClick={() => has && onSelect(day)}
      disabled={!has}
      className={[
        "relative min-h-13.5 p-1 rounded-xl text-left transition-all",
        day.isCurrent ? "bg-white" : "bg-gray-50",
        has ? "hover:shadow-sm hover:ring-1 hover:ring-primary-200 cursor-pointer" : "cursor-default",
        isToday ? "ring-2 ring-primary-400" : "",
      ].join(" ")}
    >
      <span className={[
        "text-xs font-semibold block mb-0.5",
        isToday ? "text-primary-700" : day.isCurrent ? "text-gray-600" : "text-gray-300",
      ].join(" ")}>
        {day.date.getDate()}
      </span>

      {has && (
        <div className="flex flex-col gap-0.5">
          {day.sessions.slice(0, 2).map((s) => {
            const ok  = day.attendedIds.has(s.id);
            const cls = TYPE_COLORS[s.sessionType as SessionType] ?? "bg-gray-100 text-gray-600";
            return (
              <span key={s.id} className={[
                "block text-[9px] font-medium px-1 rounded leading-tight truncate",
                cls,
                !ok ? "opacity-40 line-through" : "",
              ].join(" ")}>
                T{s.sessionNumber}
              </span>
            );
          })}
          {day.sessions.length > 2 && <span className="text-[9px] text-gray-400 px-1">+{day.sessions.length - 2}</span>}
        </div>
      )}

      {has && (
        <span className={[
          "absolute top-1 right-1 w-2 h-2 rounded-full",
          allAttended ? "bg-emerald-400" : anyAttended ? "bg-amber-400" : "bg-red-300",
        ].join(" ")} />
      )}
    </button>
  );
}

// ── main page ──────────────────────────────────────────────────────────────────

export default function StudentCalendarPage() {
  const today = new Date();
  const [subjectId, setSubjectId]   = useState<number | null>(null);
  const [year, setYear]             = useState(today.getFullYear());
  const [month, setMonth]           = useState(today.getMonth());
  const [selected, setSelected]     = useState<DayData | null>(null);

  const { data: attendanceData, isLoading: loadingAtt } = useMyAttendance(subjectId);
  const { data: allSessions = [],  isLoading: loadingSess } = useSessions(subjectId);

  const loading = loadingAtt || loadingSess;

  // Set of session IDs the student attended
  const attendedSessionIds = new Set(
    (attendanceData?.attendances ?? []).map((a: MyAttendance) => a.session.id),
  );

  // Map from date key → sessions that day (using session createdAt)
  const sessionsByKey = new Map<string, Session[]>();
  for (const s of allSessions) {
    const k = toKey(new Date(s.createdAt));
    const list = sessionsByKey.get(k) ?? [];
    list.push(s);
    sessionsByKey.set(k, list);
  }

  const days = buildGrid(year, month, sessionsByKey, attendedSessionIds);

  const sessionsThisMonth = days
    .filter((d) => d.isCurrent)
    .reduce((acc, d) => acc + d.sessions.length, 0);

  const attendedThisMonth = days
    .filter((d) => d.isCurrent)
    .reduce((acc, d) => acc + d.sessions.filter((s) => attendedSessionIds.has(s.id)).length, 0);

  const prevMonth = () => {
    if (month === 0) { setMonth(11); setYear((y) => y - 1); } else setMonth((m) => m - 1);
    setSelected(null);
  };
  const nextMonth = () => {
    if (month === 11) { setMonth(0); setYear((y) => y + 1); } else setMonth((m) => m + 1);
    setSelected(null);
  };

  return (
    <Layout>
      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        <PageHeader
          icon={<Calendar size={18} className="text-primary-600 mt-1" />}
          title="Kalendar prisustva"
          subtitle="Pregled termina i vašeg prisustva po mesecu"
          action={
            <SubjectSelector
              value={subjectId}
              onChange={(id) => { setSubjectId(id); setSelected(null); }}
              role="student"
            />
          }
        />

        {!subjectId && <EmptyState message="Odaberite predmet da vidite kalendar" />}

        {subjectId && loading && <SkeletonTable rows={6} cols={7} />}

        {subjectId && !loading && allSessions.length === 0 && (
          <EmptyState message="Nema termina za ovaj predmet." />
        )}

        {subjectId && !loading && allSessions.length > 0 && (
          <div className="card space-y-4">
            {/* Nav */}
            <div className="flex items-center justify-between">
              <button onClick={prevMonth} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100 transition-colors">
                <ChevronLeft size={16} className="text-gray-500" />
              </button>
              <div className="text-center">
                <p className="text-sm font-semibold text-gray-900">{MONTHS[month]} {year}</p>
                {sessionsThisMonth > 0 ? (
                  <p className="text-xs text-gray-400">
                    {attendedThisMonth}/{sessionsThisMonth} termina prisustvovano
                  </p>
                ) : (
                  <p className="text-xs text-gray-400">Nema termina ovog meseca</p>
                )}
              </div>
              <button onClick={nextMonth} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100 transition-colors">
                <ChevronRight size={16} className="text-gray-500" />
              </button>
            </div>

            {/* Weekday headers */}
            <div className="grid grid-cols-7 gap-1">
              {WEEKDAYS.map((w) => (
                <div key={w} className="text-center text-[10px] font-semibold text-gray-400 py-1">{w}</div>
              ))}
            </div>

            {/* Grid */}
            <div className="grid grid-cols-7 gap-1">
              {days.map((day, i) => (
                <DayCell key={i} day={day} onSelect={setSelected} />
              ))}
            </div>

            {/* Legend */}
            <div className="flex items-center gap-4 pt-1 border-t border-gray-100">
              <span className="flex items-center gap-1.5 text-xs text-gray-500">
                <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />Prisutan
              </span>
              <span className="flex items-center gap-1.5 text-xs text-gray-500">
                <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />Delimično
              </span>
              <span className="flex items-center gap-1.5 text-xs text-gray-500">
                <span className="w-2 h-2 rounded-full bg-red-300 inline-block" />Odsutan
              </span>
            </div>

            {/* Selected day detail */}
            {selected && (
              <div className="border-t border-gray-100 pt-4 space-y-2" style={{ animation: "var(--animate-fade-in-up)" }}>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  {selected.date.toLocaleDateString("sr-RS", { day: "2-digit", month: "long", year: "numeric" })}
                </p>
                {selected.sessions.map((s) => {
                  const ok = attendedSessionIds.has(s.id);
                  return (
                    <div key={s.id} className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 bg-gray-50">
                      <TypeBadge type={s.sessionType as SessionType} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">Termin #{s.sessionNumber}</p>
                        <p className="text-xs text-gray-400">
                          {new Date(s.createdAt).toLocaleTimeString("sr-RS", { hour: "2-digit", minute: "2-digit" })}
                        </p>
                      </div>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${ok ? "bg-emerald-100 text-emerald-700" : "bg-red-50 text-red-500"}`}>
                        {ok ? "Prisutan" : "Odsutan"}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
