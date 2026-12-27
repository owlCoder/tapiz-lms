import { useMemo, useState } from "react";
import { useStudentFilterOptions, useStudents } from "../../students";
import { useSubjectStudents } from "../../subjects";
import { useDebounce } from "../../../shared/hooks/useDebounce";
import type { StudentActivityFilters } from "../types";

const PAGE_SIZE = 8;
const NO_FILTERS: StudentActivityFilters = { search: "", smer: "", year: "", subjectId: null };

/**
 * The student list beside the activity view. A chosen subject lists everyone enrolled in it and
 * filters them here; otherwise the server searches and pages the whole register.
 */
export function useStudentActivityList() {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [page, setPage] = useState(1);
  const search = useDebounce(filters.search, 400);
  const bySubject = filters.subjectId !== null;

  const server = useStudents(page, PAGE_SIZE, search || undefined, filters.smer || undefined, filters.year ? Number(filters.year) : undefined);
  const enrolled = useSubjectStudents(filters.subjectId);
  const { data: options } = useStudentFilterOptions();

  const matching = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase();
    return (enrolled.data ?? [])
      .map((entry) => entry.student)
      .filter((s) => (!filters.smer || s.smer === filters.smer) && (!filters.year || s.enrollmentYear === Number(filters.year)))
      .filter((s) => !needle || `${s.lastName} ${s.firstName} ${s.smer} ${s.indexNumber}/${s.enrollmentYear}`.toLocaleLowerCase().includes(needle))
      .sort((a, b) => a.lastName.localeCompare(b.lastName) || a.firstName.localeCompare(b.firstName));
  }, [enrolled.data, filters.smer, filters.year, search]);

  const total = bySubject ? matching.length : (server.data?.total ?? 0);

  return {
    filters,
    change: (patch: Partial<StudentActivityFilters>) => { setFilters((current) => ({ ...current, ...patch })); setPage(1); },
    reset: () => { setFilters(NO_FILTERS); setPage(1); },
    filtered: Boolean(filters.search || filters.smer || filters.year || bySubject),
    students: bySubject ? matching.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) : (server.data?.data ?? []),
    total,
    page,
    setPage,
    pageSize: PAGE_SIZE,
    totalPages: bySubject ? Math.ceil(total / PAGE_SIZE) : (server.data?.totalPages ?? 1),
    loading: bySubject ? enrolled.isLoading : server.isLoading,
    smerOptions: options?.smerOptions ?? [],
    yearOptions: (options?.enrollmentYearOptions ?? []).map(String),
  };
}
