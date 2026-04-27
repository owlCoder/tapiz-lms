// Istorijski trend po studentu — prisustvo po sedmicama i napredak ocena.
import { useState, useMemo } from "react";
import Layout from "../../components/layout/UILayout";
import { PageHeader } from "../../components/shared/PageHeader";
import { SectionTitle } from "../../components/shared/SectionTitle";
import {
  useStudents,
  useMySubjects,
  useAttendanceStats,
  useAttendanceMatrix,
  useSessions,
} from "../../hooks/useQueries";
import { User, CheckCircle, Alert, Book } from "../../components/icons";
import { Bar } from "react-chartjs-2";
import type { AttendanceStats, AttendanceMatrix } from "../../models/attendance/AttendanceStats";
import type { Student } from "../../models/students/Student";
import type { Subject } from "../../models/subjects/Subject";

// ── helpers ──────────────────────────────────────────────────────────────────

function getPrimary(shade: number) {
  return (
    getComputedStyle(document.documentElement)
      .getPropertyValue(`--color-primary-${shade}`)
      .trim() || "#6d28d9"
  );
}

function getStudentRow(stats: AttendanceStats, indexNumber: string) {
  return stats.perStudent.find((s) => String(s.indexNumber) === String(indexNumber));
}

function getStudentMatrix(matrix: AttendanceMatrix, indexNumber: string) {
  return matrix.rows.find((r) => String(r.indexNumber) === String(indexNumber));
}

// Group session attendance into "weeks" (every 4 sessions = 1 week bucket)
function buildWeeklyBuckets(
  matrixRow: ReturnType<typeof getStudentMatrix>,
  sessions: { id: number; sessionNumber: number; createdAt: string }[],
): { label: string; present: number; total: number }[] {
  if (!matrixRow || sessions.length === 0) return [];

  const BUCKET_SIZE = 4;
  const sorted = [...sessions].sort((a, b) => a.sessionNumber - b.sessionNumber);
  const buckets: { label: string; present: number; total: number }[] = [];

  for (let i = 0; i < sorted.length; i += BUCKET_SIZE) {
    const chunk = sorted.slice(i, i + BUCKET_SIZE);
    const present = chunk.filter((s) => matrixRow.sessions[s.id]).length;
    const startNum = chunk[0].sessionNumber;
    const endNum = chunk[chunk.length - 1].sessionNumber;
    buckets.push({
      label: startNum === endNum ? `T${startNum}` : `T${startNum}–${endNum}`,
      present,
      total: chunk.length,
    });
  }
  return buckets;
}

// ── Sub-components ────────────────────────────────────────────────────────────

interface StudentPickerProps {
  students: Student[];
  value: number | null;
  onChange: (id: number) => void;
  loading: boolean;
}

function StudentPicker({ students, value, onChange, loading }: StudentPickerProps) {
  const [search, setSearch] = useState("");
  const filtered = students.filter((s) => {
    const q = search.toLowerCase();
    return (
      s.firstName.toLowerCase().includes(q) ||
      s.lastName.toLowerCase().includes(q) ||
      String(s.indexNumber).includes(q) ||
      s.email.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-2">
      <input
        type="text"
        placeholder="Pretraži studenta..."
        className="input-field text-sm w-full"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      {loading ? (
        <div className="text-sm text-gray-400 p-2">Učitavanje...</div>
      ) : (
        <div className="max-h-56 overflow-y-auto rounded-lg border border-gray-200 divide-y divide-gray-100">
          {filtered.slice(0, 30).map((s) => (
            <button
              key={s.id}
              onClick={() => onChange(s.id)}
              className={`w-full text-left px-3 py-2.5 text-sm transition-colors ${
                value === s.id
                  ? "bg-primary-50 text-primary-800"
                  : "hover:bg-gray-50 text-gray-700"
              }`}
            >
              <span className="font-medium">{s.lastName} {s.firstName}</span>
              <span className="ml-2 text-xs text-gray-400">
                {s.smer}/{s.indexNumber}/{s.enrollmentYear}
              </span>
            </button>
          ))}
          {filtered.length === 0 && (
            <p className="text-sm text-gray-400 text-center py-4">Nema rezultata</p>
          )}
        </div>
      )}
    </div>
  );
}

interface SubjectCardProps {
  subject: Subject;
  stats: AttendanceStats;
  matrix: AttendanceMatrix;
  student: Student;
  sessions: { id: number; sessionNumber: number; createdAt: string }[];
}

function SubjectAttendanceCard({ subject, stats, matrix, student, sessions }: SubjectCardProps) {
  const p700 = getPrimary(700);
  const indexNumber = String(student.indexNumber);
  const row = getStudentRow(stats, indexNumber);
  const matrixRow = getStudentMatrix(matrix, indexNumber);

  if (!row || !matrixRow) {
    return (
      <div className="card border border-dashed border-gray-200">
        <p className="text-sm font-medium text-gray-600">{subject.name}</p>
        <p className="text-xs text-gray-400 mt-1">Student nije upisan ili nema podataka</p>
      </div>
    );
  }

  const present = parseInt(row.count);
  const total = stats.totalSessions;
  const absences = total - present;
  const pctVal = total > 0 ? Math.round((present / total) * 100) : 0;
  const atRisk = absences > subject.absenceThreshold;
  const weeklyBuckets = buildWeeklyBuckets(matrixRow, sessions);

  // Session-by-session attendance dots
  const sessionDots = Object.entries(matrixRow.sessions)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([sessionId, wasPresent]) => ({ sessionId, wasPresent }));

  return (
    <div className={`card border-l-4 ${atRisk ? "border-red-400" : "border-emerald-400"}`}>
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="font-semibold text-gray-900 text-sm">{subject.name}</p>
          <p className="text-xs text-gray-400">[{subject.code}] · Prag izostanaka: {subject.absenceThreshold}</p>
        </div>
        <div className="text-right">
          <p className={`text-xl font-bold ${atRisk ? "text-red-600" : "text-emerald-600"}`}>
            {pctVal}%
          </p>
          <p className="text-xs text-gray-400">{present}/{total} termina</p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden mb-3">
        <div
          className={`h-full rounded-full transition-all ${atRisk ? "bg-red-400" : "bg-emerald-400"}`}
          style={{ width: `${pctVal}%` }}
        />
      </div>

      {/* Status badge */}
      <div className="flex items-center gap-2 mb-4">
        {atRisk ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200">
            <Alert size={11} /> At-risk — {absences} izostanaka (max {subject.absenceThreshold})
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle size={11} /> U normi — {absences} izostanaka
          </span>
        )}
      </div>

      {/* Attendance dots grid */}
      {sessionDots.length > 0 && (
        <div className="mb-4">
          <p className="text-xs text-gray-500 mb-1.5">Prisustvo po terminima</p>
          <div className="flex flex-wrap gap-1">
            {sessionDots.map(({ sessionId, wasPresent }, i) => (
              <div
                key={sessionId}
                title={`Termin ${i + 1}: ${wasPresent ? "Prisutan" : "Odsutan"}`}
                className={`w-5 h-5 rounded-sm text-[9px] font-bold flex items-center justify-center transition-all cursor-default
                  ${wasPresent
                    ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                    : "bg-red-100 text-red-600 border border-red-200"
                  }`}
              >
                {i + 1}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Weekly buckets chart */}
      {weeklyBuckets.length > 1 && (
        <div>
          <p className="text-xs text-gray-500 mb-2">Trend prisustva (grupe od 4 termina)</p>
          <Bar
            data={{
              labels: weeklyBuckets.map((b) => b.label),
              datasets: [
                {
                  label: "Prisutan",
                  data: weeklyBuckets.map((b) => b.present),
                  backgroundColor: weeklyBuckets.map((b) =>
                    b.present < b.total / 2 ? "#fca5a5" : p700 + "cc",
                  ),
                  borderRadius: 4,
                },
              ],
            }}
            options={{
              responsive: true,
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
  );
}

// Wrapper that fetches per-subject data
interface SubjectDataFetcherProps {
  subject: Subject;
  student: Student;
}

function SubjectDataFetcher({ subject, student }: SubjectDataFetcherProps) {
  const { data: stats } = useAttendanceStats(subject.id);
  const { data: matrix } = useAttendanceMatrix(subject.id);
  const { data: sessions = [] } = useSessions(subject.id);

  if (!stats || !matrix) {
    return (
      <div className="card animate-pulse">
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
      sessions={sessions}
    />
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function StudentTrendPage() {
  const { data: studentsPage, isLoading: loadingStudents } = useStudents(1, 200);
  const { data: subjects = [], isLoading: loadingSubjects } = useMySubjects();
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);

  const students = studentsPage?.data ?? [];
  const selectedStudent = students.find((s) => s.id === selectedStudentId) ?? null;

  // Overall stats across all subjects (using the stats we have)

  const summaryInfo = useMemo(() => {
    if (!selectedStudent) return null;
    return {
      name: `${selectedStudent.firstName} ${selectedStudent.lastName}`,
      index: `${selectedStudent.smer}/${selectedStudent.indexNumber}/${selectedStudent.enrollmentYear}`,
      email: selectedStudent.email,
      enrolled: selectedStudent.enrollmentYear,
    };
  }, [selectedStudent]);

  return (
    <Layout wide>
      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        <PageHeader
          icon={<User size={18} className="text-primary-600 mt-1" />}
          title="Istorijski trend studenta"
          subtitle="Prisustvo po terminima, sedmicama i napredak po predmetima"
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left: student picker */}
          <div className="lg:col-span-1">
            <div className="card sticky top-6">
              <SectionTitle>Odaberite studenta</SectionTitle>
              <p className="text-xs text-gray-400 mb-3">Pretražite po imenu, prezimenu ili broju indeksa</p>
              <StudentPicker
                students={students}
                value={selectedStudentId}
                onChange={setSelectedStudentId}
                loading={loadingStudents}
              />

              {/* Student info card */}
              {summaryInfo && (
                <div className="mt-4 p-3 rounded-xl bg-primary-50 border border-primary-100">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-primary-600 flex items-center justify-center text-white text-sm font-bold shrink-0">
                      {selectedStudent?.firstName?.[0]}{selectedStudent?.lastName?.[0]}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-900 text-sm truncate">{summaryInfo.name}</p>
                      <p className="text-xs text-primary-700 font-mono">{summaryInfo.index}</p>
                      <p className="text-xs text-gray-400 truncate">{summaryInfo.email}</p>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center gap-1 text-xs text-gray-500">
                    <Book size={11} />
                    <span>{subjects.length} predmeta u sistemu</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: per-subject attendance cards */}
          <div className="lg:col-span-2 space-y-4">
            {!selectedStudent && (
              <div className="card text-center py-16 text-gray-400">
                <User size={40} className="mx-auto mb-3 opacity-30" />
                <p>Odaberite studenta sa liste</p>
                <p className="text-xs mt-1 text-gray-300">Videćete detaljan pregled prisustva po predmetima</p>
              </div>
            )}

            {selectedStudent && loadingSubjects && (
              <div className="card text-center py-12 text-gray-400">
                <div className="w-6 h-6 border-2 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                Učitavanje predmeta...
              </div>
            )}

            {selectedStudent && !loadingSubjects && subjects.length === 0 && (
              <div className="card text-center py-12 text-gray-400">
                <Book size={32} className="mx-auto mb-2 opacity-30" />
                Nemate nijedan predmet
              </div>
            )}

            {selectedStudent && subjects.map((subject) => (
              <SubjectDataFetcher
                key={subject.id}
                subject={subject}
                student={selectedStudent}
              />
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
