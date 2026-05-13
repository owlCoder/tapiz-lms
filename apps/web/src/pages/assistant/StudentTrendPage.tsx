// Istorijski trend po studentu — prisustvo po sedmicama i napredak ocena.
import { useState, useCallback, useMemo } from "react";
import Layout from "../../components/layout/UILayout";
import { PageHeader } from "../../components/shared/PageHeader";
import { useStudents, useMySubjects, useSubjectStudents } from "../../hooks/useQueries";
import { useDebounce } from "../../hooks/debouncer/useDebounce";
import { User, Book, Search, ChevronDown, X, Info } from "../../components/icons";
import { StudentPicker } from "../../components/student-trend/StudentPicker";
import { SubjectDataFetcher } from "../../components/student-trend/SubjectAttendanceCard";
import { SkeletonStudentsTrendPage } from "../../components/ui/skeleton/StudentsTrendSkeleton";

const PAGE_SIZE = 5;

export default function StudentTrendPage() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const [selectedSmer, setSelectedSmer] = useState<string>("");
  const [selectedYear, setSelectedYear] = useState<string>("");
  const [selectedSubjectForStudentFilter, setSelectedSubjectForStudentFilter] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);

  // ── Server-side paginated + filtered student list ─────────────────────────────
  const { data: pageResult, isLoading: loadingStudents } = useStudents(
    page,
    PAGE_SIZE,
    debouncedSearch || undefined,
    selectedSmer || undefined,
    selectedYear ? Number(selectedYear) : undefined,
  );

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const students = pageResult?.data ?? [];
  const totalItems = pageResult?.total ?? 0;
  const totalPages = pageResult?.totalPages ?? 1;

  // ── Subject filter: get enrolled student IDs from the existing endpoint ───────
  const { data: enrolledRaw = [], isLoading: loadingEnrolled } = useSubjectStudents(selectedSubjectForStudentFilter);
  const enrolledIds = useMemo(() => {
    if (!selectedSubjectForStudentFilter) return null;
    return new Set(enrolledRaw.map((ss) => ss.student.id));
  }, [enrolledRaw, selectedSubjectForStudentFilter]);

  // When subject filter is active, filter the current page client-side.
  // The server already scoped by smer/year/search; subject enrollment is a secondary pass.
  const visibleStudents = useMemo(() => {
    if (!enrolledIds) return students;
    return students.filter((s) => enrolledIds.has(s.id));
  }, [students, enrolledIds]);

  const { data: subjects = [], isLoading: loadingSubjects } = useMySubjects();

  // ── Options for dropdowns (first 100 students, no filters) ────────────────────
  const { data: allForOptions } = useStudents(1, 100);
  const smerOptions = useMemo(() => {
    const set = new Set((allForOptions?.data ?? []).map((s) => s.smer).filter(Boolean));
    return Array.from(set).sort();
  }, [allForOptions]);
  const yearOptions = useMemo(() => {
    const set = new Set((allForOptions?.data ?? []).map((s) => String(s.enrollmentYear)).filter(Boolean));
    return Array.from(set).sort((a, b) => Number(b) - Number(a));
  }, [allForOptions]);

  const selectedStudent = visibleStudents.find((s) => s.id === selectedStudentId) ?? null;

  // ── Handlers ─────────────────────────────────────────────────────────────────
  const resetFilters = useCallback(() => {
    setSearch("");
    setSelectedSmer("");
    setSelectedYear("");
    setSelectedSubjectForStudentFilter(null);
    setPage(1);
    setSelectedStudentId(null);
  }, []);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
    setSelectedStudentId(null);
  };

  const handleFilterChange = (updater: () => void) => {
    updater();
    setPage(1);
    setSelectedStudentId(null);
  };

  const subjectOptions = useMemo(() => subjects.map((s) => ({ id: s.id, name: s.name })), [subjects]);

  const isSubjectFilterLoading = selectedSubjectForStudentFilter ? loadingEnrolled : false;
  const studentPickerLoading = loadingStudents || isSubjectFilterLoading;

  // When subject filter is active, pagination is collapsed to just the visible results
  const displayTotal = enrolledIds ? visibleStudents.length : totalItems;
  const displayPages = enrolledIds ? 1 : totalPages;

  return (
    <Layout wide>
      {loadingStudents ? (

        <SkeletonStudentsTrendPage />
      ) : (
        <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
          <PageHeader
            icon={<User size={18} className="text-primary-600 mt-1" />}
            title="Pregled detalja o studentu"
            subtitle="Prisustvo po terminima, sedmicama i napredak po predmetima"
          />

          <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-primary-50 border border-primary-100 text-xs text-primary-700">
            <Info size={14} className="shrink-0 mt-0.5" />
            <p>
              Detaljan pregled prisustva i napretka po studentu — sedmična aktivnost, poeni po predmetima i istorija
              pohađanja tokom semestra. Odaberite studenta na levoj strani.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Left column: student selector */}
            <div className="lg:col-span-1">
              <div className="rounded-xl border border-primary-100 bg-white shadow-sm sticky top-6 p-4">
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary-50">
                      <User size={18} className="text-primary-600" />
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-gray-900">Studenti</h3>
                      <p className="text-xs text-primary-600 mt-0.5">Odaberite studenta za prikaz aktivnosti</p>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-gray-400 mb-4">
                  Filtrirajte po smeru, godini upisa, predmetu ili pretražite
                </p>

                <div className="space-y-3 mb-4">
                  <div className="relative">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Npr: PR 5  ili  PR 5/2025"
                      className="input-field text-sm w-full pl-9 pr-3"
                      value={search}
                      onChange={(e) => handleSearchChange(e.target.value)}
                    />
                    {search && (
                      <button
                        onClick={resetFilters}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                        title="Obriši pretragu"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <div className="flex-1 relative">
                      <select
                        value={selectedSmer}
                        onChange={(e) => handleFilterChange(() => setSelectedSmer(e.target.value))}
                        className="input-field text-sm w-full appearance-none pr-8"
                      >
                        <option value="">Svi smerovi</option>
                        {smerOptions.map((s) => (<option key={s} value={s}>{s}</option>))}
                      </select>
                      <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                    </div>
                    <div className="flex-1 relative">
                      <select
                        value={selectedYear}
                        onChange={(e) => handleFilterChange(() => setSelectedYear(e.target.value))}
                        className="input-field text-sm w-full appearance-none pr-8"
                      >
                        <option value="">Sve godine</option>
                        {yearOptions.map((y) => (<option key={y} value={y}>{y}</option>))}
                      </select>
                      <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                    </div>
                  </div>

                  <div className="relative">
                    <select
                      value={selectedSubjectForStudentFilter ?? ""}
                      onChange={(e) =>
                        handleFilterChange(() =>
                          setSelectedSubjectForStudentFilter(e.target.value ? Number(e.target.value) : null)
                        )
                      }
                      className="input-field w-full appearance-none pr-8"
                    >
                      <option value="">Svi predmeti</option>
                      {subjectOptions.map((sub) => (<option key={sub.id} value={sub.id}>{sub.name}</option>))}
                    </select>
                    <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                  </div>
                </div>

                {isSubjectFilterLoading && (
                  <div className="text-xs text-gray-400 mb-2">Učitavanje podataka o predmetu...</div>
                )}

                <StudentPicker
                  students={visibleStudents}
                  currentPage={page}
                  totalPages={displayPages}
                  totalItems={displayTotal}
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

            {/* Right column: subject cards */}
            <div className="lg:col-span-2">
              {!selectedStudent && !loadingStudents && (
                <div className="rounded-xl border border-primary-100 bg-white shadow-sm text-center py-16 text-gray-400">
                  <User size={40} className="mx-auto mb-3 opacity-30" />
                  <p>Odaberite studenta sa liste</p>
                  <p className="text-xs mt-1 text-gray-300">Videćete detaljan pregled prisustva po predmetima</p>
                </div>
              )}

              {selectedStudent && loadingSubjects && (
                <div className="rounded-xl border border-primary-100 bg-white shadow-sm text-center py-12 text-gray-400">
                  <div className="w-6 h-6 border-2 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                  Učitavanje predmeta...
                </div>
              )}

              {selectedStudent && !loadingSubjects && subjects.length === 0 && (
                <div className="rounded-xl border border-primary-100 bg-white shadow-sm text-center py-12 text-gray-400">
                  <Book size={32} className="mx-auto mb-2 opacity-30" />
                  Nemate nijedan predmet
                </div>
              )}

              {selectedStudent && !loadingSubjects && subjects.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {subjects.map((subject) => (
                    <SubjectDataFetcher key={subject.id} subject={subject} student={selectedStudent} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}
