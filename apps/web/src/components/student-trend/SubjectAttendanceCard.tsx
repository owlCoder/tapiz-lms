import { useMemo } from "react";
import { Bar } from "react-chartjs-2";
import { Book, Alert, CheckCircle, Info } from "../icons";
import { useAttendanceStats, useAttendanceMatrix, useSessions } from "../../hooks/useQueries";
import { getStudentRow, getStudentMatrix, buildWeeklyBuckets } from "../../utils/studentTrendHelpers";
import { getPrimary } from "../../utils/theme";
import type { AttendanceStats, AttendanceMatrix } from "../../models/attendance/AttendanceStats";
import type { Student } from "../../models/students/Student";
import type { Subject } from "../../models/subjects/Subject";
import type { Session } from "../../models/sessions/Session";

interface SubjectAttendanceCardProps {
  subject: Subject;
  stats: AttendanceStats;
  matrix: AttendanceMatrix;
  student: Student;
  sessions: Session[];
}

export function SubjectAttendanceCard({
  subject,
  stats,
  matrix,
  student,
  sessions,
}: SubjectAttendanceCardProps) {
  const indexNumber = String(student.indexNumber);
  const row = getStudentRow(stats, indexNumber);
  const matrixRow = getStudentMatrix(matrix, indexNumber);

  const primaryColor = useMemo(() => getPrimary(700), []);

  const sessionsByType = useMemo(() => {
    if (!matrixRow) return {};
    const grouped: Record<
      string,
      { sessionId: number; sessionNumber: number; wasPresent: boolean }[]
    > = {};
    const sortedEntries = Object.entries(matrixRow.sessions).sort(
      ([a], [b]) => Number(a) - Number(b),
    );
    for (const [sessionId, wasPresent] of sortedEntries) {
      const session = sessions.find((s) => s.id === Number(sessionId));
      if (!session) continue;
      const type = session.sessionType;
      if (!grouped[type]) grouped[type] = [];
      grouped[type].push({
        sessionId: Number(sessionId),
        sessionNumber: session.sessionNumber,
        wasPresent: wasPresent as boolean,
      });
    }
    for (const type in grouped) {
      grouped[type].sort((a, b) => a.sessionNumber - b.sessionNumber);
    }
    return grouped;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matrixRow?.sessions, sessions]);

  if (!row || !matrixRow) {
    return (
      <div className="rounded-xl border border-primary-50 bg-white p-4 shadow-sm">
        <p className="text-sm font-medium text-gray-600">{subject.name}</p>
        <p className="text-xs text-gray-400 mt-1 flex gap-1">
          <Info size={18} /> Student nije upisan ili nema podataka
        </p>
      </div>
    );
  }

  const present = matrixRow.totalCount;
  const total = matrix.totalSessions;
  const absences = total - present;
  const pctVal = total > 0 ? Math.round((present / total) * 100) : 0;
  const atRisk = absences > subject.absenceThreshold;
  const weeklyBuckets = buildWeeklyBuckets(matrixRow, sessions);
  const sessionTypes = Object.keys(sessionsByType).sort();

  return (
    <div className="rounded-xl border border-primary-50 bg-white shadow-sm overflow-hidden transition-all">
      <div className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary-50">
              <Book size={18} className="text-primary-600" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-900">{subject.name}</h3>
              <p className="text-xs text-primary-600 mt-0.5">
                [{subject.code}] · Prag izostanaka: {subject.absenceThreshold}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className={`text-xl font-bold ${atRisk ? "text-red-600" : "text-emerald-600"}`}>
              {pctVal}%
            </p>
            <p className="text-xs text-gray-600">
              {present}/{total} termina
            </p>
          </div>
        </div>

        <div className="h-2 bg-gray-100 rounded-full overflow-hidden mb-3">
          <div
            className={`h-full rounded-full transition-all ${atRisk ? "bg-red-400" : "bg-emerald-400"}`}
            style={{ width: `${pctVal}%` }}
          />
        </div>

        <div className="flex items-center gap-2 mb-4">
          {atRisk ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200">
              <Alert size={11} /> U riziku: {absences} izostanaka (dozvoljeno {subject.absenceThreshold})
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              <CheckCircle size={11} /> U normi: {absences} izostanaka
            </span>
          )}
        </div>

        {Object.keys(sessionsByType).length > 0 && (
          <div className="mb-5">
            <p className="text-xs font-medium text-gray-700 mb-2">Prisustvo po terminima</p>
            <div className="space-y-3">
              {sessionTypes.map((type) => {
                const dots = sessionsByType[type];
                return (
                  <div key={type}>
                    <p className="text-[10px] text-primary-600 mb-1">{type}</p>
                    <div className="flex flex-wrap gap-1">
                      {dots.map(({ sessionId, sessionNumber, wasPresent }) => (
                        <div
                          key={sessionId}
                          title={`${type} termin ${sessionNumber}: ${wasPresent ? "Prisutan" : "Odsutan"}`}
                          className={`w-6 h-6 rounded-md text-[10px] font-bold flex items-center justify-center transition-all cursor-default ${
                            wasPresent
                              ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                              : "bg-red-100 text-red-600 border border-red-200"
                          }`}
                        >
                          {sessionNumber}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {weeklyBuckets.length > 1 && (
          <div>
            <div className="flex items-center gap-1 mb-2">
              <p className="text-xs text-gray-600">Trend prisustva (grupe od 4 termina)</p>
              <div className="relative group">
                <Info size={12} className="text-gray-400 cursor-help" />
                <div className="absolute bottom-full left-0 mb-1 w-48 p-1.5 bg-gray-800 text-white text-[10px] rounded-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                  Prikazuje ukupno prisustvo u grupama od 4 uzastopne sesije (bez obzira na tip)
                </div>
              </div>
            </div>
            <Bar
              data={{
                labels: weeklyBuckets.map((b) => b.label),
                datasets: [
                  {
                    label: "Prisutan",
                    data: weeklyBuckets.map((b) => b.present),
                    backgroundColor: primaryColor,
                    borderRadius: 4,
                  },
                ],
              }}
              options={{
                responsive: true,
                maintainAspectRatio: true,
                plugins: { legend: { display: false } },
                scales: {
                  y: {
                    beginAtZero: true,
                    max: Math.max(...weeklyBuckets.map((b) => b.total)) + 1,
                    ticks: { stepSize: 1, color: "rgba(148,163,184,0.9)" },
                    grid: { color: "rgba(148,163,184,0.2)" },
                    border: { color: "rgba(148,163,184,0.9)" },
                  },
                  x: {
                    ticks: { color: "rgba(148,163,184,0.9)", font: { size: 9 } },
                    grid: { display: false },
                    border: { color: "rgba(148,163,184,0.9)" },
                  },
                },
              }}
            />
          </div>
        )}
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

  return (
    <SubjectAttendanceCard
      subject={subject}
      stats={stats}
      matrix={matrix}
      student={student}
      sessions={sessions as Session[]}
    />
  );
}
