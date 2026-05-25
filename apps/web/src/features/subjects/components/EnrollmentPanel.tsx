// Two-column panel for enrolling and unenrolling students on a subject.
import { useState, useMemo } from "react";
import { Student } from "../../../shared/models/Student";
import { StudentSubject } from "../../../shared/models/StudentSubject";
import { SmerFilterBar } from "./SmerFilterBar";
import { YearFilterBar } from "./YearFilterBar";
import { AvailableStudentList } from "./AvailableStudentList";
import { EnrolledStudentList } from "./EnrolledStudentList";
import { useDebounce } from "../../../shared/hooks/useDebounce";

const STUDENTS_PER_PAGE = 10;

interface Props {
  // Available side (server-paginated)
  availableStudents: Student[];
  availableTotalCount: number;
  availablePage: number;
  availableTotalPages: number;
  loadingAvailable: boolean;
  availableFilters: { smer: string; enrollmentYear: string | number; search: string };
  onAvailableFilterChange: (key: string, value: unknown) => void;
  onAvailablePageChange: (p: number) => void;
  onEnroll: (studentId: number) => Promise<void> | void;
  onEnrollBulk: (studentIds: number[]) => Promise<void>;
  batchEnrollLoading?: boolean;

  // Enrolled side (client‑side – unchanged)
  enrolledStudents: StudentSubject[];
  enrollLoading: number | null;
  loadingEnrolled: boolean;
  enrolledPage: number;
  onEnrolledPageChange: (p: number) => void;
  onUnenroll: (studentId: number) => void;
  // New props for batch unenroll (handled by parent)
  batchUnenrollLoading?: boolean;
  onBatchUnenroll?: (studentIds: number[]) => Promise<void>;
}

export function EnrollmentPanel({
  availableStudents,
  availableTotalCount,
  availablePage,
  availableTotalPages,
  loadingAvailable,
  availableFilters,
  onAvailableFilterChange,
  onAvailablePageChange,
  onEnroll,
  onEnrollBulk,
  batchEnrollLoading = false,
  enrolledStudents,
  enrollLoading,
  loadingEnrolled,
  enrolledPage,
  onEnrolledPageChange,
  onUnenroll,
  batchUnenrollLoading = false,
  onBatchUnenroll,
}: Props) {
  // Enrolled side local state (only filters, no batch loading)
  const [enrolledFilterSmers, setEnrolledFilterSmers] = useState<Set<string>>(new Set());
  const [enrolledYearFilter, setEnrolledYearFilter] = useState<Set<number>>(new Set());
  const [enrolledSearch, setEnrolledSearch] = useState("");
  const debouncedEnrolledSearch = useDebounce(enrolledSearch, 1500);

  const sortedEnrolled = useMemo(
    () => [...enrolledStudents].sort((a, b) => a.student.indexNumber - b.student.indexNumber),
    [enrolledStudents],
  );

  const enrolledSmers = useMemo(
    () => [...new Set(sortedEnrolled.map((ss) => ss.student.smer))].sort(),
    [sortedEnrolled],
  );
  const enrolledYears = useMemo(
    () => [...new Set(sortedEnrolled.map((ss) => ss.student.enrollmentYear))].sort((a, b) => b - a),
    [sortedEnrolled],
  );

  const filteredEnrolled = useMemo(() => {
    let f = sortedEnrolled;
    if (enrolledFilterSmers.size > 0) f = f.filter((ss) => enrolledFilterSmers.has(ss.student.smer));
    if (enrolledYearFilter.size > 0) f = f.filter((ss) => enrolledYearFilter.has(ss.student.enrollmentYear));
    if (debouncedEnrolledSearch.trim()) {
      const q = debouncedEnrolledSearch.trim().toLowerCase();
      f = f.filter((ss) =>
        `${ss.student.lastName} ${ss.student.firstName}`.toLowerCase().includes(q) ||
        `${ss.student.firstName} ${ss.student.lastName}`.toLowerCase().includes(q) ||
        `${ss.student.smer}${ss.student.indexNumber}/${ss.student.enrollmentYear}`.toLowerCase().includes(q),
      );
    }
    return f;
  }, [sortedEnrolled, enrolledFilterSmers, enrolledYearFilter, debouncedEnrolledSearch]);

  const enrolledTotalPages = Math.max(1, Math.ceil(filteredEnrolled.length / STUDENTS_PER_PAGE));
  const enrolledPageStudents = filteredEnrolled.slice(
    (enrolledPage - 1) * STUDENTS_PER_PAGE,
    enrolledPage * STUDENTS_PER_PAGE
  );

  const toggle = <T,>(
    setFn: React.Dispatch<React.SetStateAction<Set<T>>>,
    value: T,
    resetPage: () => void,
  ) => {
    setFn((prev) => {
      const next = new Set(prev);
      if (next.has(value)) next.delete(value);
      else next.add(value);
      resetPage();
      return next;
    });
  };

  const availableSmers = useMemo(
    () => [...new Set(availableStudents.map((s) => s.smer))].sort(),
    [availableStudents],
  );
  const availableYears = useMemo(
    () => [...new Set(availableStudents.map((s) => s.enrollmentYear))].sort((a, b) => b - a),
    [availableStudents],
  );

  const hasAvailableFilter =
    availableFilters.smer !== "" ||
    availableFilters.enrollmentYear !== "" ||
    availableFilters.search !== "";

  const activeSmerSet = new Set(availableFilters.smer ? [availableFilters.smer] : []);
  const activeYearSet = new Set(
    availableFilters.enrollmentYear ? [Number(availableFilters.enrollmentYear)] : []
  );

  return (
    <div className="space-y-4">
      {/* AVAILABLE SIDE – server‑paginated */}
      <AvailableStudentList
        pageStudents={availableStudents}
        filteredCount={availableTotalCount}
        page={availablePage}
        totalPages={availableTotalPages}
        enrollLoading={enrollLoading}
        batchLoading={batchEnrollLoading}
        loadingEnrolled={loadingAvailable}
        hasActiveFilter={hasAvailableFilter}
        onEnroll={onEnroll}
        onBatchEnroll={() => onEnrollBulk(availableStudents.map((s) => s.id))}
        onPageChange={onAvailablePageChange}
        onClearFilter={() => {
          onAvailableFilterChange("smer", "");
          onAvailableFilterChange("enrollmentYear", "");
          onAvailableFilterChange("search", "");
          onAvailablePageChange(1);
        }}
        searchValue={availableFilters.search}
        onSearchChange={(value) => {
          onAvailableFilterChange("search", value);
          onAvailablePageChange(1);
        }}
        filterBar={
          <>
            <YearFilterBar
              years={availableYears}
              active={activeYearSet}
              onToggle={(y) => {
                const newValue = activeYearSet.has(y) ? "" : y;
                onAvailableFilterChange("enrollmentYear", newValue);
                onAvailablePageChange(1);
              }}
            />
            <SmerFilterBar
              smers={availableSmers}
              active={activeSmerSet}
              onToggle={(s) => {
                const newValue = activeSmerSet.has(s) ? "" : s;
                onAvailableFilterChange("smer", newValue);
                onAvailablePageChange(1);
              }}
            />
          </>
        }
      />

      {/* ENROLLED SIDE – client‑side */}
      <EnrolledStudentList
        pageStudents={enrolledPageStudents}
        filteredCount={filteredEnrolled.length}
        page={enrolledPage}
        totalPages={enrolledTotalPages}
        enrollLoading={enrollLoading}
        batchUnenrollLoading={batchUnenrollLoading}
        loadingEnrolled={loadingEnrolled}
        hasActiveFilter={enrolledFilterSmers.size > 0 || enrolledYearFilter.size > 0 || enrolledSearch.trim().length > 0}
        onUnenroll={onUnenroll}
        onBatchUnenroll={() => {
          if (onBatchUnenroll) {
            onBatchUnenroll(enrolledPageStudents.map((ss) => ss.student.id));
          }
        }}
        onPageChange={onEnrolledPageChange}
        onClearFilter={() => {
          setEnrolledFilterSmers(new Set());
          setEnrolledYearFilter(new Set());
          setEnrolledSearch("");
          onEnrolledPageChange(1);
        }}
        searchValue={enrolledSearch}
        onSearchChange={(value) => {
          setEnrolledSearch(value);
          onEnrolledPageChange(1);
        }}
        filterBar={
          <>
            <YearFilterBar
              years={enrolledYears}
              active={enrolledYearFilter}
              onToggle={(y) => toggle(setEnrolledYearFilter, y, () => onEnrolledPageChange(1))}
            />
            <SmerFilterBar
              smers={enrolledSmers}
              active={enrolledFilterSmers}
              onToggle={(s) => toggle(setEnrolledFilterSmers, s, () => onEnrolledPageChange(1))}
            />
          </>
        }
      />
    </div>
  );
}
