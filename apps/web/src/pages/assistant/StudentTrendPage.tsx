// Istorijski trend po studentu — prisustvo po sedmicama i napredak ocena.
import { useState, useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import Layout from "../../components/layout/UILayout";
import { PageHeader } from "../../components/shared/PageHeader";
import { useStudents, useMySubjects } from "../../hooks/useQueries";
import { useDebounce } from "../../hooks/debouncer/useDebounce";
import { User, Book, Search, ChevronDown, X } from "../../components/icons";
import { StudentPicker } from "../../components/student-trend/StudentPicker";
import { SubjectDataFetcher } from "../../components/student-trend/SubjectAttendanceCard";
import { attendanceService } from "../../services/attendanceService";

const PAGE_SIZE = 5;

// Helper: parse search query like "PR 5" or "PR 5/2025"
function parseSearchQuery(query: string): {
  smer?: string;
  indexPrefix?: string;
  year?: number;
} {
  const trimmed = query.trim();
  if (!trimmed) return {};

  // Try to match pattern: [smer] index/year   or   index/year   or just index
  // Examples: "PR 5/2025", "PR 5", "5/2025", "5"
  const parts = trimmed.split(/\s+/);
  let smer: string | undefined;
  let indexPart: string | undefined;
  let year: number | undefined;

  if (parts.length === 1) {
    // Only one token: could be "5" or "5/2025"
    const token = parts[0];
    if (token.includes("/")) {
      const [idx, yr] = token.split("/");
      indexPart = idx;
      if (yr && !isNaN(Number(yr))) year = Number(yr);
    } else {
      indexPart = token;
    }
  } else if (parts.length >= 2) {
    // Last token might contain "/"
    const last = parts[parts.length - 1];
    const rest = parts.slice(0, -1).join(" ");
    // Assume rest is smer (e.g., "PR", "SI", etc.)
    smer = rest;
    if (last.includes("/")) {
      const [idx, yr] = last.split("/");
      indexPart = idx;
      if (yr && !isNaN(Number(yr))) year = Number(yr);
    } else {
      indexPart = last;
    }
  }

  return {
    smer: smer ? smer.toUpperCase() : undefined,
    indexPrefix: indexPart,
    year,
  };
}

export default function StudentTrendPage() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300); // shorter debounce for better UX
  const [selectedSmer, setSelectedSmer] = useState<string>("");
  const [selectedYear, setSelectedYear] = useState<string>("");
  const [selectedSubjectForStudentFilter, setSelectedSubjectForStudentFilter] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);

  // Fetch ALL students (no server search) – used for filtering & pagination
  const { data: allStudentsData, isLoading: loadingAllStudents } = useStudents(1, 9999);
  const allStudents = useMemo(() => allStudentsData?.data ?? [], [allStudentsData]);

  const { data: subjects = [], isLoading: loadingSubjects } = useMySubjects();

  const { data: subjectAttendanceStats, isLoading: loadingSubjectStats } = useQuery({
    queryKey: ["attendance-stats", selectedSubjectForStudentFilter],
    queryFn: () =>
      attendanceService.getStats(selectedSubjectForStudentFilter!).then((r) => r.data),
    enabled: !!selectedSubjectForStudentFilter,
  });

  const enrolledIndexNumbers = useMemo(() => {
    if (!subjectAttendanceStats) return null;
    return new Set(subjectAttendanceStats.perStudent.map((s) => String(s.indexNumber)));
  }, [subjectAttendanceStats]);

  // Parse search query once (debounced)
  const searchFilters = useMemo(() => parseSearchQuery(debouncedSearch), [debouncedSearch]);

  // Apply all filters (dropdowns + parsed search)
  const filteredStudents = useMemo(() => {
    let filtered = allStudents;

    // 1. Smer dropdown
    if (selectedSmer) {
      filtered = filtered.filter(s => s.smer === selectedSmer);
    }
    // 2. Year dropdown
    if (selectedYear) {
      filtered = filtered.filter(s => String(s.enrollmentYear) === selectedYear);
    }
    // 3. Subject filter (student must be enrolled in the selected subject)
    if (selectedSubjectForStudentFilter && enrolledIndexNumbers) {
      filtered = filtered.filter(s => enrolledIndexNumbers.has(String(s.indexNumber)));
    }
    // 4. Search query parsing
    // 4. Search query parsing
    if (searchFilters.smer) {
      filtered = filtered.filter(s => s.smer === searchFilters.smer);
    }
    if (searchFilters.indexPrefix) {
      filtered = filtered.filter(s => String(s.indexNumber).startsWith(searchFilters.indexPrefix!));
    }
    if (searchFilters.year) {
      filtered = filtered.filter(s => s.enrollmentYear === searchFilters.year);
    }

    return filtered;
  }, [allStudents, selectedSmer, selectedYear, selectedSubjectForStudentFilter, enrolledIndexNumbers, searchFilters]);

  // Client-side pagination
  const totalItems = filteredStudents.length;
  const totalPages = Math.ceil(totalItems / PAGE_SIZE);
  const paginatedStudents = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredStudents.slice(start, start + PAGE_SIZE);
  }, [filteredStudents, page]);

  const selectedStudent = paginatedStudents.find(s => s.id === selectedStudentId) ?? null;

  // Reset all filters
  const resetFilters = useCallback(() => {
    setSearch("");
    setSelectedSmer("");
    setSelectedYear("");
    setSelectedSubjectForStudentFilter(null);
    setPage(1);
    setSelectedStudentId(null);
  }, []);

  // Handlers
  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
    setSelectedStudentId(null);
  };

  const handleStudentFilterChange = (updater: () => void) => {
    updater();
    setPage(1);
    setSelectedStudentId(null);
  };

  const smerOptions = useMemo(() => {
    const smerSet = new Set(allStudents.map(s => s.smer).filter(Boolean));
    return Array.from(smerSet).sort();
  }, [allStudents]);

  const yearOptions = useMemo(() => {
    const yearSet = new Set(allStudents.map(s => String(s.enrollmentYear)).filter(Boolean));
    return Array.from(yearSet).sort((a, b) => Number(b) - Number(a));
  }, [allStudents]);

  const subjectOptions = useMemo(() => subjects.map(s => ({ id: s.id, name: s.name })), [subjects]);

  const isSubjectFilterLoading = selectedSubjectForStudentFilter ? loadingSubjectStats : false;
  const studentPickerLoading = loadingAllStudents || isSubjectFilterLoading;

  return (
    <Layout wide>
      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        <PageHeader
          icon={<User size={18} className="text-primary-600 mt-1" />}
          title="Pregled detalja o studentu"
          subtitle="Prisustvo po terminima, sedmicama i napredak po predmetima"
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left column: student selector */}
          <div className="lg:col-span-1">
            <div className="rounded-xl border border-primary-50 bg-white shadow-sm sticky top-6 p-4">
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
                  {search && <button
                    onClick={resetFilters}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                    title="Obriši pretragu"
                  >
                    <X size={14} />
                  </button>
                  }
                </div>

                <div className="flex gap-2">
                  <div className="flex-1 relative">
                    <select
                      value={selectedSmer}
                      onChange={(e) => handleStudentFilterChange(() => setSelectedSmer(e.target.value))}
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
                      onChange={(e) => handleStudentFilterChange(() => setSelectedYear(e.target.value))}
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
                      handleStudentFilterChange(() =>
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

          {/* Right column: subject cards */}
          <div className="lg:col-span-2 space-y-4">
            {!selectedStudent && !loadingAllStudents && (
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

            {selectedStudent &&
              !loadingSubjects &&
              subjects.map((subject) => (
                <SubjectDataFetcher key={subject.id} subject={subject} student={selectedStudent} />
              ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}