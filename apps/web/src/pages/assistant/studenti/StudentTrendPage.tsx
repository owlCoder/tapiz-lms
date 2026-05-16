// Istorijski trend po studentu — prisustvo po sedmicama i napredak ocena.
import { useState, useCallback, useMemo } from "react";
import Layout from "../../../shared/components/layout/UILayout";
import { PageHeader } from "../../../shared/components/shared/PageHeader";
import { useStudents } from "../../../features/students/hooks/useStudentQueries";
import { useMySubjects, useSubjectStudents } from "../../../features/subjects/hooks/useSubjectQueries";
import { useDebounce } from "../../../shared/hooks/useDebounce";
import { User, Book, Search, X, Info } from "../../../shared/components/icons";
import { StudentPicker } from "../../../features/analytics/components/student-trend/StudentPicker";
import { SubjectDataFetcher } from "../../../features/analytics/components/student-trend/SubjectAttendanceCard";
import { SkeletonStudentsTrendPage } from "../../../shared/components/ui/skeleton/StudentsTrendSkeleton";

const PAGE_SIZE = 5;

export default function StudentTrendPage() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const [selectedSmer, setSelectedSmer] = useState<string>("");
  const [selectedYear, setSelectedYear] = useState<string>("");
  const [selectedSubjectForStudentFilter, setSelectedSubjectForStudentFilter] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);

  // -- Server-side paginated + filtered student list -----------------------------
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

  // -- Subject filter: get enrolled student IDs from the existing endpoint -------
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

  // -- Options for dropdowns (first 100 students, no filters) --------------------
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

  // -- Handlers -----------------------------------------------------------------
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

  const subjectOptions = useMemo(() => subjects.map((s) => ({ id: s.id, name: s.name, academicYear: s.academicYear })), [subjects]);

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
              Detaljan pregled prisustva i napretka po studentu — sedmicna aktivnost, poeni po predmetima i istorija
              pohadanja tokom semestra. Odaberite studenta na levoj strani.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Left column: student selector */}
            <div className="lg:col-span-1">
              <div className="border border-border bg-ink-200 sticky top-6">
                {/* Panel header */}
                <div className="border-b border-border px-4.5 py-3.5 flex items-center gap-2.5">
                  <div className="grid size-8 shrink-0 place-items-center border border-border-hi bg-ink-300 text-primary-300">
                    <User size={16} />
                  </div>
                  <div>
                    <div className="font-display text-sm font-semibold text-txt-1">Studenti</div>
                    <div className="kicker mt-0.5 text-txt-3">Odaberite studenta za prikaz aktivnosti</div>
                  </div>
                </div>

                <div className="p-4 space-y-3">
                  <div className="kicker text-txt-4">Filtrirajte po smeru, godini upisa, predmetu ili pretražite</div>

                  <div className="space-y-2">
                    <div className="relative">
                      <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-txt-4" />
                      <input
                        type="text"
                        placeholder="Npr: PR 5  ili  PR 5/2025"
                        className="w-full pl-8 pr-8 py-1.5 bg-ink-300 border border-border text-xs text-txt-1 placeholder:text-txt-4 focus:outline-none focus:border-primary-400"
                        value={search}
                        onChange={(e) => handleSearchChange(e.target.value)}
                      />
                      {search && (
                        <button
                          onClick={resetFilters}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-txt-4 hover:text-txt-2"
                          title="Obriši pretragu"
                        >
                          <X size={13} />
                        </button>
                      )}
                    </div>

                    <div className="flex gap-2">
                      <select
                        value={selectedSmer}
                        onChange={(e) => handleFilterChange(() => setSelectedSmer(e.target.value))}
                        className="flex-1 px-2 py-1.5 bg-ink-300 border border-border text-[11px] font-(--font-mono) text-txt-2"
                      >
                        <option value="">Svi smerovi</option>
                        {smerOptions.map((s) => (<option key={s} value={s}>{s}</option>))}
                      </select>
                      <select
                        value={selectedYear}
                        onChange={(e) => handleFilterChange(() => setSelectedYear(e.target.value))}
                        className="flex-1 px-2 py-1.5 bg-ink-300 border border-border text-[11px] font-(--font-mono) text-txt-2"
                      >
                        <option value="">Sve godine</option>
                        {yearOptions.map((y) => (<option key={y} value={y}>{y}</option>))}
                      </select>
                    </div>

                    <select
                      value={selectedSubjectForStudentFilter ?? ""}
                      onChange={(e) =>
                        handleFilterChange(() =>
                          setSelectedSubjectForStudentFilter(e.target.value ? Number(e.target.value) : null)
                        )
                      }
                      className="w-full px-2 py-1.5 bg-ink-300 border border-border text-[11px] font-(--font-mono) text-txt-2"
                    >
                      <option value="">Svi predmeti</option>
                      {subjectOptions.map((sub) => (<option key={sub.id} value={sub.id}>{sub.name} {sub.academicYear}</option>))}
                    </select>
                  </div>

                  {isSubjectFilterLoading && (
                    <div className="kicker text-txt-4">Učitavanje podataka o predmetu...</div>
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
                    <div className="border border-border bg-ink-300 p-3">
                      <div className="flex items-center gap-2.5">
                        <div className="size-9 bg-primary-700 flex items-center justify-center text-white text-sm font-(--font-mono) shrink-0">
                          {selectedStudent.firstName?.[0]}{selectedStudent.lastName?.[0]}
                        </div>
                        <div className="min-w-0">
                          <div className="font-display text-sm font-semibold text-txt-1 truncate">
                            {selectedStudent.firstName} {selectedStudent.lastName}
                          </div>
                          <div className="font-(--font-mono) text-[10px] text-primary-300 mt-0.5">
                            {selectedStudent.smer} {selectedStudent.indexNumber}/{selectedStudent.enrollmentYear}
                          </div>
                          <div className="text-txt-4 truncate text-xs">{selectedStudent.email}</div>
                        </div>
                      </div>
                      <div className="mt-2 flex items-center gap-1 kicker text-txt-4">
                        <Book size={11} />
                        <span>{subjects.length} predmeta u sistemu</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right column: subject cards */}
            <div className="lg:col-span-2">
              {!selectedStudent && !loadingStudents && (
                <div className="border border-border bg-ink-200 flex flex-col items-center justify-center py-16 text-txt-4">
                  <User size={36} className="mb-3 opacity-30" />
                  <p className="text-sm text-txt-3">Odaberite studenta sa liste</p>
                  <p className="kicker mt-1 text-txt-4">Videcete detaljan pregled prisustva po predmetima</p>
                </div>
              )}

              {selectedStudent && loadingSubjects && (
                <div className="border border-border bg-ink-200 flex flex-col items-center justify-center py-12 text-txt-4">
                  <div className="w-5 h-5 border-2 border-primary-400 border-t-transparent animate-spin mb-2" />
                  <span className="kicker text-txt-4">Učitavanje predmeta...</span>
                </div>
              )}

              {selectedStudent && !loadingSubjects && subjects.length === 0 && (
                <div className="border border-border bg-ink-200 flex flex-col items-center justify-center py-12 text-txt-4">
                  <Book size={28} className="mb-2 opacity-30" />
                  <span className="text-sm text-txt-3">Nemate nijedan predmet</span>
                </div>
              )}

              {selectedStudent && !loadingSubjects && subjects.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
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
