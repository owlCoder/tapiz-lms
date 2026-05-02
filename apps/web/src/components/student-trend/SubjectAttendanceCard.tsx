import { useMemo, useState } from "react";
import { Book, Alert, CheckCircle, Info } from "../icons";
import { useAttendanceStats, useAttendanceMatrix, useSessions } from "../../hooks/useQueries";
import {
  getStudentRow, getStudentMatrix, buildWeeklyBuckets, computeFilteredStats,
} from "../../utils/studentTrendHelpers";
import { getPrimary } from "../../utils/theme";
import { ALL_SESSION_TYPES, TYPE_COLORS, TYPE_ACTIVE_COLORS } from "../../constants/SessionTypes";
import type { SessionType } from "../../constants/SessionTypes";
import type { AttendanceStats, AttendanceMatrix } from "../../models/attendance/AttendanceStats";
import type { Student } from "../../models/students/Student";
import type { Subject } from "../../models/subjects/Subject";
import type { Session } from "../../models/sessions/Session";
import { AttendanceDotGrid } from "./AttendanceDotGrid";
import { AttendanceTrendChart } from "./AttendanceTrendChart";

// ── Type filter pill bar ──────────────────────────────────────────────────────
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
        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all ${active === null ? "bg-gray-800 text-white shadow-sm" : "bg-gray-100 text-gray-500 hover:bg-gray-200"}`}>
        Svi
      </button>
      {ALL_SESSION_TYPES.filter((t) => available.includes(t)).map((t) => {
        const isActive = active === t;
        const cls = isActive
          ? (TYPE_ACTIVE_COLORS[t] ?? "bg-gray-200 text-gray-800 ring-1 ring-gray-400")
          : (TYPE_COLORS[t] ?? "bg-gray-100 text-gray-600") + " opacity-60 hover:opacity-100";
        return (
          <button key={t} onClick={() => onChange(isActive ? null : t)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all ${cls}`}>
            {t}
          </button>
        );
      })}
    </div>
  );
}

// ── Main card ─────────────────────────────────────────────────────────────────
interface SubjectAttendanceCardProps {
  subject: Subject;
  stats: AttendanceStats;
  matrix: AttendanceMatrix;
  student: Student;
  sessions: Session[];
}

export function SubjectAttendanceCard({ subject, stats, matrix, student, sessions }: SubjectAttendanceCardProps) {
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

  const overallAbsences = matrixRow ? matrix.totalSessions - matrixRow.totalCount : 0;
  const atRisk = overallAbsences > subject.absenceThreshold;

  const weeklyBuckets = useMemo(
    () => (matrixRow ? buildWeeklyBuckets(matrixRow, filteredSessions) : []),
    [matrixRow, filteredSessions]
  );

  const barColor = useMemo(() => {
    const typeColorMap: Record<SessionType, string> = {
      Predavanja: "#10b981",
      "Računarske vežbe": primaryColor,
      "Auditorne vežbe": "#8b5cf6",
      "Labaratorijske vežbe": "#f59e0b",
    };
    return activeType ? (typeColorMap[activeType] ?? primaryColor) : primaryColor;
  }, [activeType, primaryColor]);

  if (!row || !matrixRow) {
    return (
      <div className="rounded-xl border border-primary-50 bg-white p-4 shadow-sm">
        <p className="text-sm font-medium text-gray-600">{subject.name}</p>
        <p className="text-xs text-gray-400 mt-1 flex gap-1"><Info size={18} /> Student nije upisan ili nema podataka</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-primary-50 bg-white shadow-sm overflow-hidden transition-all">
      <div className="p-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary-50">
              <Book size={18} className="text-primary-600" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-900">{subject.name}</h3>
              <p className="text-xs text-primary-600 mt-0.5">[{subject.code}] · Prag izostanaka: {subject.absenceThreshold}</p>
            </div>
          </div>
          <div className="text-right">
            <p className={`text-xl font-bold ${atRisk ? "text-red-600" : "text-emerald-600"}`}>{pctVal}%</p>
            <p className="text-xs text-gray-600">{present}/{total} termina</p>
            {activeType && <p className="text-[10px] text-gray-400 mt-0.5">{activeType}</p>}
          </div>
        </div>

        {/* Progress bar */}
        <div className="h-2 bg-gray-100 rounded-full overflow-hidden mb-3">
          <div className={`h-full rounded-full transition-all duration-500 ${atRisk ? "bg-red-400" : "bg-emerald-400"}`}
            style={{ width: `${pctVal}%` }} />
        </div>

        {/* Risk badge */}
        <div className="flex items-center gap-2 mb-4">
          {atRisk ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200">
              <Alert size={11} /> U riziku: {overallAbsences} izostanaka (dozvoljeno {subject.absenceThreshold})
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              <CheckCircle size={11} /> U normi: {overallAbsences} izostanaka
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

// ── Data fetcher wrapper ──────────────────────────────────────────────────────
interface SubjectDataFetcherProps {
  subject: Subject;
  student: Student;
}

export function SubjectDataFetcher({ subject, student }: SubjectDataFetcherProps) {
  const { data: stats } = useAttendanceStats(subject.id);
  const { data: matrix } = useAttendanceMatrix(subject.id);
  const { data: sessions = [] } = useSessions(subject.id);

  if (!stats || !matrix) {
    return (
      <div className="rounded-xl border border-primary-50 bg-white p-4 shadow-sm animate-pulse">
        <div className="h-4 bg-gray-200 rounded w-1/3 mb-2" />
        <div className="h-3 bg-gray-100 rounded w-1/2" />
      </div>
    );
  }
  return <SubjectAttendanceCard subject={subject} stats={stats} matrix={matrix} student={student} sessions={sessions as Session[]} />;
}
