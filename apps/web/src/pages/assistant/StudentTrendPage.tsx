// Istorijski trend po studentu — prisustvo po sedmicama i napredak ocena.
import { useState, useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import Layout from "../../components/layout/UILayout";
import { PageHeader } from "../../components/shared/PageHeader";
import {
  useStudents,
  useMySubjects,
  useAttendanceStats,
  useAttendanceMatrix,
  useSessions,
} from "../../hooks/useQueries";
import { User, CheckCircle, Alert, Book, Search, ChevronDown, Users, Info } from "../../components/icons";
import { Pagination } from "../../components/shared/Pagination";
import { Bar } from "react-chartjs-2";
import { attendanceService } from "../../services/attendanceService";
import type { AttendanceStats, AttendanceMatrix } from "../../models/attendance/AttendanceStats";
import type { Student } from "../../models/students/Student";
import type { Subject } from "../../models/subjects/Subject";
import type { Session } from "../../models/sessions/Session";

// ── helpers ──────────────────────────────────────────────────────────────────

function getStudentRow(stats: AttendanceStats, indexNumber: string) {
  return stats.perStudent.find((s) => String(s.indexNumber) === String(indexNumber));
}

function getStudentMatrix(matrix: AttendanceMatrix, indexNumber: string) {
  return matrix.rows.find((r) => String(r.indexNumber) === String(indexNumber));
}

// Group session attendance into "weeks" (every 4 sessions = 1 week bucket)
function buildWeeklyBuckets(
  matrixRow: ReturnType<typeof getStudentMatrix>,
  sessions: Session[], // sada puni Session tip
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
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  selectedStudentId: number | null;
  onSelectStudent: (id: number) => void;
  loading: boolean;
}

function StudentPicker({
  students,
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  selectedStudentId,
  onSelectStudent,
  loading,
}: StudentPickerProps) {
  return (
    <div className="space-y-4">
      {loading ? (
        <div className="text-sm text-gray-400 p-4 text-center">Učitavanje studenata...</div>
      ) : (
        <>
          <div className="text-xs text-gray-400">
            Prikazano {students.length} od {totalItems} studenata
          </div>
          <div className="max-h-80 overflow-y-auto rounded-xl border border-primary-50">
            {students.map((s) => (
              <button
                key={s.id}
                onClick={() => onSelectStudent(s.id)}
                className={`w-full text-left px-4 py-3 transition-all ${selectedStudentId === s.id
                    ? "bg-primary-50 border-l-4 border-l-primary-600"
                    : "hover:bg-gray-50 border-l-4 border-l-transparent"
                  }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900 text-sm">
                      {s.lastName} {s.firstName}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-gray-500 font-mono">
                        {s.smer} {s.indexNumber}/{s.enrollmentYear}
                      </span>
                      <span className="text-[10px] text-gray-400 truncate max-w-37.5">
                        {s.email}
                      </span>
                    </div>
                  </div>
                  {selectedStudentId === s.id && (
                    <CheckCircle size={16} className="text-primary-600 shrink-0" />
                  )}
                </div>
              </button>
            ))}
            {students.length === 0 && (
              <div className="text-center py-8 text-gray-400">
                <User size={32} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm">Nema studenata koji zadovoljavaju filtere</p>
              </div>
            )}
          </div>
          {totalPages > 1 && (
            <Pagination
              page={currentPage}
              totalPages={totalPages}
              onChange={onPageChange}
              totalItems={totalItems}
              pageSize={pageSize}
            />
          )}
        </>
      )}
    </div>
  );
}

interface SubjectCardProps {
  subject: Subject;
  stats: AttendanceStats;
  matrix: AttendanceMatrix;
  student: Student;
  sessions: Session[]; // sada Session[]
}

function SubjectAttendanceCard({ subject, stats, matrix, student, sessions }: SubjectCardProps) {
  const indexNumber = String(student.indexNumber);
  const row = getStudentRow(stats, indexNumber);
  const matrixRow = getStudentMatrix(matrix, indexNumber);

  // Svi hook-ovi prije bilo kakvog early return-a
  const primaryColor = useMemo(() => {
    const colorVar = getComputedStyle(document.documentElement)
      .getPropertyValue('--color-primary-700')
      .trim();
    return colorVar || '#6d28d9';
  }, []);

  const sessionsByType = useMemo(() => {
    if (!matrixRow) return {};
    const grouped: Record<string, { sessionId: number; sessionNumber: number; wasPresent: boolean }[]> = {};
    const sortedEntries = Object.entries(matrixRow.sessions)
      .sort(([a], [b]) => Number(a) - Number(b));

    for (const [sessionId, wasPresent] of sortedEntries) {
      const session = sessions.find(s => s.id === Number(sessionId));
      if (!session) continue;
      const type = session.sessionType;
      if (!grouped[type]) grouped[type] = [];
      grouped[type].push({
        sessionId: Number(sessionId),
        sessionNumber: session.sessionNumber,
        wasPresent: wasPresent as boolean
      });
    }
    for (const type in grouped) {
      grouped[type].sort((a, b) => a.sessionNumber - b.sessionNumber);
    }
    return grouped;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matrixRow?.sessions, sessions]);

  // Early return (nakon svih hook-ova)
  if (!row || !matrixRow) {
    return (
      <div className="rounded-xl border border-primary-50 bg-white p-4 shadow-sm">
        <p className="text-sm font-medium text-gray-600">{subject.name}</p>
        <p className="text-xs text-gray-400 mt-1 flex gap-1"><Info size={18} />
          Student nije upisan ili nema podataka</p>
      </div>
    );
  }

  const present = parseInt(row.count);
  const total = stats.totalSessions;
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
            <p className="text-xs text-gray-600">{present}/{total} termina</p>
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
                          className={`w-6 h-6 rounded-md text-[10px] font-bold flex items-center justify-center transition-all cursor-default
                            ${wasPresent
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

interface SubjectDataFetcherProps {
  subject: Subject;
  student: Student;
}

function SubjectDataFetcher({ subject, student }: SubjectDataFetcherProps) {
  const { data: stats } = useAttendanceStats(subject.id);
  const { data: matrix } = useAttendanceMatrix(subject.id);
  const { data: sessions = [] } = useSessions(subject.id); // sessions su već Session[]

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

// ── Main Page ─────────────────────────────────────────────────────────────────

const PAGE_SIZE = 5;

export default function StudentTrendPage() {
  // Filter stanja za studente
  const [search, setSearch] = useState("");
  const [selectedSmer, setSelectedSmer] = useState<string>("");
  const [selectedYear, setSelectedYear] = useState<string>("");
  const [selectedSubjectForStudentFilter, setSelectedSubjectForStudentFilter] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);

  // Učitaj sve studente
  const { data: studentsData, isLoading: loadingStudents } = useStudents(1, 9999);
  const allStudents = useMemo(() => studentsData?.data ?? [], [studentsData]);

  // Učitaj podatke o prisustvu za odabrani predmet (potrebno za filtriranje studenata po predmetu)
  const { data: subjectAttendanceStats, isLoading: loadingSubjectStats } = useQuery({
    queryKey: ['attendance-stats', selectedSubjectForStudentFilter],
    queryFn: () => attendanceService.getStats(selectedSubjectForStudentFilter!).then(r => r.data),
    enabled: !!selectedSubjectForStudentFilter,
  });

  // Skup indeksa studenata koji su upisani na odabrani predmet
  const enrolledIndexNumbers = useMemo(() => {
    if (!subjectAttendanceStats) return null;
    return new Set(subjectAttendanceStats.perStudent.map((s) => String(s.indexNumber)));
  }, [subjectAttendanceStats]);

  // Klijentsko filtriranje studenata (smer, godina, pretraga, i predmet)
  const filteredStudents = useMemo(() => {
    return allStudents.filter((student) => {
      const matchesSearch =
        search === "" ||
        student.firstName.toLowerCase().includes(search.toLowerCase()) ||
        student.lastName.toLowerCase().includes(search.toLowerCase()) ||
        String(student.indexNumber).includes(search) ||
        student.email.toLowerCase().includes(search.toLowerCase());

      const matchesSmer = selectedSmer === "" || student.smer === selectedSmer;
      const matchesYear = selectedYear === "" || String(student.enrollmentYear) === selectedYear;

      const matchesSubject = !selectedSubjectForStudentFilter ||
        (enrolledIndexNumbers && enrolledIndexNumbers.has(String(student.indexNumber)));

      return matchesSearch && matchesSmer && matchesYear && matchesSubject;
    });
  }, [allStudents, search, selectedSmer, selectedYear, selectedSubjectForStudentFilter, enrolledIndexNumbers]);

  // Paginacija
  const totalItems = filteredStudents.length;
  const totalPages = Math.ceil(totalItems / PAGE_SIZE);
  const paginatedStudents = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredStudents.slice(start, start + PAGE_SIZE);
  }, [filteredStudents, page]);

  const { data: subjects = [], isLoading: loadingSubjects } = useMySubjects();
  const selectedStudent = paginatedStudents.find((s) => s.id === selectedStudentId) ?? null;

  const resetPageAndSelection = useCallback(() => {
    setPage(1);
    setSelectedStudentId(null);
  }, []);

  const handleStudentFilterChange = (updater: () => void) => {
    updater();
    resetPageAndSelection();
  };

  // Dinamičke opcije za smer i godinu
  const smerOptions = useMemo(() => {
    const smerSet = new Set(allStudents.map((s) => s.smer).filter(Boolean));
    return Array.from(smerSet).sort();
  }, [allStudents]);

  const yearOptions = useMemo(() => {
    const yearSet = new Set(allStudents.map((s) => String(s.enrollmentYear)).filter(Boolean));
    return Array.from(yearSet).sort((a, b) => Number(b) - Number(a));
  }, [allStudents]);

  const subjectOptions = useMemo(() => {
    return subjects.map((s) => ({ id: s.id, name: s.name }));
  }, [subjects]);

  const isSubjectFilterLoading = selectedSubjectForStudentFilter ? loadingSubjectStats : false;
  const studentPickerLoading = loadingStudents || isSubjectFilterLoading;

  return (
    <Layout wide>
      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        <PageHeader
          icon={<User size={18} className="text-primary-600 mt-1" />}
          title="Pregled detalja o studentu"
          subtitle="Prisustvo po terminima, sedmicama i napredak po predmetima"
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Leva kolona: Izbor studenta sa filterima */}
          <div className="lg:col-span-1">
            <div className="rounded-xl border border-primary-50 bg-white shadow-sm sticky top-6 p-4">
              {/* Header with icon, title, and subtitle */}
              <div className="flex items-center gap-3 mb-5">
                <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary-50">
                  <Users size={18} className="text-primary-600" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-gray-900">
                    Studenti
                  </h3>
                  <p className="text-xs text-primary-600 mt-0.5">
                    Odaberite studenta za prikaz aktivnosti
                  </p>
                </div>
              </div>
              <p className="text-xs text-gray-400 mb-4">
                Filtrirajte po smeru, godini upisa, predmetu ili pretražite
              </p>

              <div className="space-y-3 mb-4">
                {/* Pretraga */}
                <div className="relative">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Pretražite po imenu, prezimenu, indeksu..."
                    className="input-field text-sm w-full pl-9 pr-3"
                    value={search}
                    onChange={(e) => handleStudentFilterChange(() => setSearch(e.target.value))}
                  />
                </div>

                {/* Smer i godina */}
                <div className="flex gap-2">
                  <div className="flex-1 relative">
                    <select
                      value={selectedSmer}
                      onChange={(e) => handleStudentFilterChange(() => setSelectedSmer(e.target.value))}
                      className="input-field text-sm w-full appearance-none pr-8"
                    >
                      <option value="">Svi smerovi</option>
                      {smerOptions.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                  </div>
                  <div className="flex-1 relative">
                    <select
                      value={selectedYear}
                      onChange={(e) => handleStudentFilterChange(() => setSelectedYear(e.target.value))}
                      className="input-field text-sm w-full appearance-none pr-8"
                    >
                      <option value="">Sve godine</option>
                      {yearOptions.map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                    <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                  </div>
                </div>

                {/* Filter po predmetu (za listu studenata) */}
                <div className="relative">
                  <select
                    value={selectedSubjectForStudentFilter ?? ""}
                    onChange={(e) => handleStudentFilterChange(() => setSelectedSubjectForStudentFilter(e.target.value ? Number(e.target.value) : null))}
                    className="input-field w-full appearance-none pr-8"
                  >
                    <option value="">Svi predmeti</option>
                    {subjectOptions.map((sub) => (
                      <option key={sub.id} value={sub.id}>{sub.name}</option>
                    ))}
                  </select>
                  <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                </div>
              </div>

              {isSubjectFilterLoading && (
                <div className="text-xs text-gray-400 mb-2">Učitavanje podataka o predmetu...</div>
              )}

              <StudentPicker
                students={paginatedStudents}
                currentPage={page}
                totalPages={totalPages}
                totalItems={totalItems}
                pageSize={PAGE_SIZE}
                onPageChange={(newPage) => setPage(newPage)}
                selectedStudentId={selectedStudentId}
                onSelectStudent={setSelectedStudentId}
                loading={studentPickerLoading}
              />

              {selectedStudent && (
                <div className="mt-4 p-3 rounded-xl bg-primary-50 border border-primary-100">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-primary-700! flex items-center justify-center text-white text-sm font-bold shrink-0">
                      {selectedStudent.firstName?.[0]}{selectedStudent.lastName?.[0]}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-900 text-sm truncate">
                        {selectedStudent.firstName} {selectedStudent.lastName}
                      </p>
                      <p className="text-xs text-primary-700 font-mono">
                        {selectedStudent.smer} {selectedStudent.indexNumber}/{selectedStudent.enrollmentYear}
                      </p>
                      <p className="text-xs text-gray-400 truncate">{selectedStudent.email}</p>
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

          {/* Desna kolona: Prikaz svih predmeta za izabranog studenta */}
          <div className="lg:col-span-2 space-y-4">
            {!selectedStudent && (
              <div className="rounded-xl border border-primary-50 bg-white shadow-sm text-center py-16 text-gray-400">
                <User size={40} className="mx-auto mb-3 opacity-30" />
                <p>Odaberite studenta sa liste</p>
                <p className="text-xs mt-1 text-gray-300">Videćete detaljan pregled prisustva po predmetima</p>
              </div>
            )}

            {selectedStudent && loadingSubjects && (
              <div className="rounded-xl border border-primary-50 bg-white shadow-sm text-center py-12 text-gray-400">
                <div className="w-6 h-6 border-2 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                Učitavanje predmeta...
              </div>
            )}

            {selectedStudent && !loadingSubjects && subjects.length === 0 && (
              <div className="rounded-xl border border-primary-50 bg-white shadow-sm text-center py-12 text-gray-400">
                <Book size={32} className="mx-auto mb-2 opacity-30" />
                Nemate nijedan predmet
              </div>
            )}

            {selectedStudent && !loadingSubjects && subjects.map((subject) => (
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