import { useMemo, useState } from "react";
import { Book, Alert, CheckCircle, Info } from "../../../../shared/components/icons";
import { useAttendanceStats, useAttendanceMatrix } from "../../../../features/attendance/hooks/useAttendanceQueries";
import { useSessions } from "../../../../features/attendance/hooks/useSessionQueries";
import {
  getStudentRow, getStudentMatrix, buildWeeklyBuckets, computeFilteredStats,
} from "../../../../utils/studentTrendHelpers";
import { getPrimary } from "../../../../utils/theme";
import { ALL_SESSION_TYPES, TYPE_DOT_LEGEND } from "../../../../constants/SessionTypes";
import type { SessionType } from "../../../../constants/SessionTypes";
import type { AttendanceStats, AttendanceMatrix } from "../../../../shared/models/AttendanceStats";
import type { Student } from "../../../../shared/models/Student";
import type { Subject } from "../../../../shared/models/Subject";
import type { Session } from "../../../../shared/models/Session";
import { AttendanceDotGrid } from "./AttendanceDotGrid";
import { AttendanceTrendChart } from "./AttendanceTrendChart";

// -- Type filter pill bar ------------------------------------------------------
interface TypeTabsProps {
  available: SessionType[];
  active: SessionType | null;
  onChange: (t: SessionType | null) => void;
}

function TypeTabs({ available, active, onChange }: TypeTabsProps) {
  if (available.length < 2) return null;
  return (
    <div className="flex flex-wrap gap-1 mb-4">
      <button onClick={() => onChange(null)}
        className={`px-2.5 py-1 font-(--font-mono) text-[10px] tracking-widest border transition-all ${active === null ? "bg-primary-300 border-primary-300 text-black" : "bg-transparent border-border-hi text-txt-3"}`}>
        SVE
      </button>
      {ALL_SESSION_TYPES.filter((t) => available.includes(t)).map((t) => {
        const isActive = active === t;
        return (
          <button key={t} onClick={() => onChange(isActive ? null : t)}
            className={`px-2.5 py-1 font-(--font-mono) text-[10px] tracking-widest border transition-all ${isActive ? "bg-primary-300 border-primary-300 text-black" : "bg-transparent border-border-hi text-txt-3"}`}>
            {t.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}

// -- Main card -----------------------------------------------------------------
interface SubjectAttendanceCardProps {
  subject: Subject;
  stats: AttendanceStats;
  matrix: AttendanceMatrix;
  student: Student;
  sessions: Session[];
}

function SubjectAttendanceCard({ subject, stats, matrix, student, sessions }: SubjectAttendanceCardProps) {
  const indexNumber = String(student.indexNumber);
  const row = getStudentRow(stats, indexNumber);
  const matrixRow = getStudentMatrix(matrix, indexNumber);
  const primaryColor = useMemo(() => getPrimary(700), []);
  const [activeType, setActiveType] = useState<SessionType | null>(null);

  const availableTypes = useMemo<SessionType[]>(() => {
    const set = new Set(sessions.map((s) => s.sessionType as SessionType));
    return ALL_SESSION_TYPES.filter((t) => set.has(t));
  }, [sessions]);

  const filteredSessions = useMemo(
    () => (activeType ? sessions.filter((s) => s.sessionType === activeType) : sessions),
    [sessions, activeType]
  );

  const sessionsByType = useMemo(() => {
    if (!matrixRow) return {};
    const grouped: Record<string, { sessionId: number; sessionNumber: number; wasPresent: boolean }[]> = {};
    const sortedEntries = Object.entries(matrixRow.sessions).sort(([a], [b]) => Number(a) - Number(b));
    for (const [sessionId, wasPresent] of sortedEntries) {
      const session = filteredSessions.find((s) => s.id === Number(sessionId));
      if (!session) continue;
      const type = session.sessionType;
      if (!grouped[type]) grouped[type] = [];
      grouped[type].push({ sessionId: Number(sessionId), sessionNumber: session.sessionNumber, wasPresent: wasPresent as boolean });
    }
    for (const type in grouped) grouped[type].sort((a, b) => a.sessionNumber - b.sessionNumber);
    return grouped;
  }, [matrixRow, filteredSessions]);

  const { present, total } = useMemo(
    () => (matrixRow ? computeFilteredStats(matrixRow, filteredSessions) : { present: 0, total: 0 }),
    [matrixRow, filteredSessions]
  );
  const pctVal = total > 0 ? Math.round((present / total) * 100) : 0;

  const overallAbsences = matrixRow ? sessions.length - matrixRow.totalCount : 0;
  const atRisk = overallAbsences > subject.absenceThreshold;

  const weeklyBuckets = useMemo(
    () => (matrixRow ? buildWeeklyBuckets(matrixRow, filteredSessions) : []),
    [matrixRow, filteredSessions]
  );

  const barColor = useMemo(() => {
    return activeType ? (TYPE_DOT_LEGEND[activeType] ?? primaryColor) : primaryColor;
  }, [activeType, primaryColor]);

  if (!row || !matrixRow) {
    return (
      <div className="border border-border bg-ink-200 p-4 flex items-start gap-2.5 self-start w-full">
        <div className="grid size-8 shrink-0 place-items-center border border-border-hi bg-ink-300 text-primary-300">
          <Book size={16} />
        </div>
        <div>
          <div className="font-display text-sm font-semibold text-txt-1">{subject.name}</div>
          <div className="kicker mt-0.5 text-txt-4">{subject.academicYear}</div>
          <div className="kicker text-txt-4 flex items-center gap-1 mt-0.5"><Info size={12} /> Student nije upisan ili nema podataka</div>
        </div>
      </div>
    );
  }

  return (
    <div className="border border-border bg-ink-200 flex flex-col animate-fade-in-up">
      {/* Header */}
      <div className="border-b border-border px-4.5 py-3.5 flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="grid size-8 shrink-0 place-items-center border border-border-hi bg-ink-300 text-primary-300">
            <Book size={16} />
          </div>
          <div className="min-w-0">
            <div className="font-display text-sm font-semibold text-txt-1 truncate">{subject.name}</div>
            <div className="kicker mt-0.5 text-txt-4">{subject.academicYear} · Prag: {subject.absenceThreshold}</div>
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className={`font-(--font-mono) text-xl ${atRisk ? "text-warn" : "text-signal-400"}`}>{pctVal}%</div>
          <div className="font-(--font-mono) text-[10px] text-txt-4">{present}/{total} termina</div>
          {activeType && <div className="kicker text-txt-4 mt-0.5">{activeType}</div>}
        </div>
      </div>

      <div className="p-4 flex flex-col gap-3">
        {/* Progress bar */}
        <div className="h-1 bg-ink-400 overflow-hidden">
          <div className={`h-full transition-all duration-500 ${atRisk ? "bg-warn" : "bg-signal-400"}`}
            style={{ width: `${pctVal}%` }} />
        </div>

        {/* Risk badge */}
        <div>
          {atRisk ? (
            <span className="inline-flex items-center gap-1 font-(--font-mono) text-[10px] px-2 py-0.5 bg-warn/10 text-warn border border-warn/30">
              <Alert size={10} /> U riziku: {overallAbsences} izostanaka (dozvoljeno {subject.absenceThreshold})
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 font-(--font-mono) text-[10px] px-2 py-0.5 bg-signal-400/10 text-signal-400 border border-signal-400/30">
              <CheckCircle size={10} /> U normi: {overallAbsences} izostanaka
            </span>
          )}
        </div>

        <TypeTabs available={availableTypes} active={activeType} onChange={setActiveType} />
        <AttendanceDotGrid sessionsByType={sessionsByType} />
        <AttendanceTrendChart buckets={weeklyBuckets} barColor={barColor} activeType={activeType} />
      </div>
    </div>
  );
}

// -- Data fetcher wrapper ------------------------------------------------------
interface SubjectDataFetcherProps {
  subject: Subject;
  student: Student;
}

export function SubjectDataFetcher({ subject, student }: SubjectDataFetcherProps) {
  const { data: stats, isLoading: statsLoading, isError: statsError } = useAttendanceStats(subject.id);
  const { data: matrix, isLoading: matrixLoading, isError: matrixError } = useAttendanceMatrix(subject.id);
  const { data: sessions = [] } = useSessions(subject.id);

  if (statsLoading || matrixLoading) {
    return (
      <div className="border border-border bg-ink-200 p-4 animate-pulse">
        <div className="h-4 bg-ink-400 rounded w-1/3 mb-2" />
        <div className="h-3 bg-ink-400 rounded w-1/2" />
      </div>
    );
  }

  if (statsError || matrixError || !stats || !matrix) {
    return (
      <div className="border border-border bg-ink-200 p-4 flex items-start gap-2.5 self-start w-full">
        <div className="grid size-8 shrink-0 place-items-center border border-border-hi bg-ink-300 text-primary-300">
          <Book size={16} />
        </div>
        <div>
          <div className="font-display text-sm font-semibold text-txt-1">{subject.name}</div>
          <div className="kicker mt-0.5 text-txt-4">{subject.academicYear}</div>
          <div className="kicker text-txt-4 flex items-center gap-1 mt-0.5"><Info size={12} /> Podaci nisu dostupni</div>
        </div>
      </div>
    );
  }

  return <SubjectAttendanceCard subject={subject} stats={stats} matrix={matrix} student={student} sessions={sessions as Session[]} />;
}
