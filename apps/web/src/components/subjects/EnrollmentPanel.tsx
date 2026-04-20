// Two-column panel for enrolling and unenrolling students on a subject.
import { useState, useMemo } from "react";
import { Student } from "../../models/students/Student";
import { StudentSubject } from "../../models/students/StudentSubject";
import { SmerFilterBar, YearFilterBar } from "./EnrollmentFilters";
import { AvailableStudentList, EnrolledStudentList } from "./EnrollmentStudentList";

const STUDENTS_PER_PAGE = 10;

interface Props {
  availableStudents: Student[];
  enrolledStudents: StudentSubject[];
  enrollLoading: number | null;
  loadingEnrolled: boolean;
  availablePage: number;
  enrolledPage: number;
  subjectName: string;
  onAvailablePageChange: (p: number) => void;
  onEnrolledPageChange: (p: number) => void;
  onEnroll: (studentId: number) => Promise<void> | void;
  onEnrollBulk: (studentIds: number[]) => Promise<void>;
  onUnenroll: (studentId: number) => void;
}

export function EnrollmentPanel({
  availableStudents,
  enrolledStudents,
  enrollLoading,
  loadingEnrolled,
  availablePage,
  enrolledPage,
  onAvailablePageChange,
  onEnrolledPageChange,
  onEnroll,
  onEnrollBulk,
  onUnenroll,
}: Props) {
  const [availableFilterSmers, setAvailableFilterSmers] = useState<Set<string>>(new Set());
  const [enrolledFilterSmers,  setEnrolledFilterSmers]  = useState<Set<string>>(new Set());
  const [availableYearFilter,  setAvailableYearFilter]  = useState<Set<number>>(new Set());
  const [enrolledYearFilter,   setEnrolledYearFilter]   = useState<Set<number>>(new Set());
  const [batchLoading, setBatchLoading]                 = useState(false);
  const [batchUnenrollLoading, setBatchUnenrollLoading] = useState(false);

  // ── sorted source arrays ─────────────────────────────────────────────────────
  const sortedAvailable = useMemo(
    () => [...availableStudents].sort((a, b) => a.indexNumber - b.indexNumber),
    [availableStudents],
  );
  const sortedEnrolled = useMemo(
    () => [...enrolledStudents].sort((a, b) => a.student.indexNumber - b.student.indexNumber),
    [enrolledStudents],
  );

  // ── filter options ───────────────────────────────────────────────────────────
  const availableSmers = useMemo(() => [...new Set(sortedAvailable.map((s) => s.smer))].sort(), [sortedAvailable]);
  const enrolledSmers  = useMemo(() => [...new Set(sortedEnrolled.map((ss) => ss.student.smer))].sort(), [sortedEnrolled]);
  const availableYears = useMemo(() => [...new Set(sortedAvailable.map((s) => s.enrollmentYear))].sort((a, b) => b - a), [sortedAvailable]);
  const enrolledYears  = useMemo(() => [...new Set(sortedEnrolled.map((ss) => ss.student.enrollmentYear))].sort((a, b) => b - a), [sortedEnrolled]);

  // ── filtered lists ───────────────────────────────────────────────────────────
  const filteredAvailable = useMemo(() => {
    let f = sortedAvailable;
    if (availableFilterSmers.size > 0) f = f.filter((s) => availableFilterSmers.has(s.smer));
    if (availableYearFilter.size > 0)  f = f.filter((s) => availableYearFilter.has(s.enrollmentYear));
    return f;
  }, [sortedAvailable, availableFilterSmers, availableYearFilter]);

  const filteredEnrolled = useMemo(() => {
    let f = sortedEnrolled;
    if (enrolledFilterSmers.size > 0) f = f.filter((ss) => enrolledFilterSmers.has(ss.student.smer));
    if (enrolledYearFilter.size > 0)  f = f.filter((ss) => enrolledYearFilter.has(ss.student.enrollmentYear));
    return f;
  }, [sortedEnrolled, enrolledFilterSmers, enrolledYearFilter]);

  // ── pagination ───────────────────────────────────────────────────────────────
  const availableTotalPages = Math.max(1, Math.ceil(filteredAvailable.length / STUDENTS_PER_PAGE));
  const enrolledTotalPages  = Math.max(1, Math.ceil(filteredEnrolled.length  / STUDENTS_PER_PAGE));
  const availablePageStudents = filteredAvailable.slice((availablePage - 1) * STUDENTS_PER_PAGE, availablePage * STUDENTS_PER_PAGE);
  const enrolledPageStudents  = filteredEnrolled.slice( (enrolledPage  - 1) * STUDENTS_PER_PAGE, enrolledPage  * STUDENTS_PER_PAGE);

  // ── filter toggle helpers ────────────────────────────────────────────────────
  const toggle = <T,>(
    set: Set<T>,
    setFn: React.Dispatch<React.SetStateAction<Set<T>>>,
    value: T,
    resetPage: () => void,
  ) => {
    setFn((prev) => {
      const next = new Set(prev);
      if (next.has(value)) next.delete(value); else next.add(value);
      console.log(set) // remove later
      resetPage();
      return next;
    });
  };

  // ── batch actions ────────────────────────────────────────────────────────────
  const handleBatchEnroll = async () => {
    const ids = availablePageStudents.map((s) => s.id);
    if (!ids.length) return;
    setBatchLoading(true);
    try { await onEnrollBulk(ids); } catch { void 0; } finally { setBatchLoading(false); }
  };

  const handleBatchUnenroll = async () => {
    const ids = enrolledPageStudents.map((ss) => ss.student.id);
    if (!ids.length) return;
    setBatchUnenrollLoading(true);
    try { for (const id of ids) await onUnenroll(id); } catch { void 0; } finally { setBatchUnenrollLoading(false); }
  };

  // ── render ───────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-4">
      <AvailableStudentList
        pageStudents={availablePageStudents}
        filteredCount={filteredAvailable.length}
        page={availablePage}
        totalPages={availableTotalPages}
        enrollLoading={enrollLoading}
        batchLoading={batchLoading}
        loadingEnrolled={loadingEnrolled}
        hasActiveFilter={availableFilterSmers.size > 0 || availableYearFilter.size > 0}
        onEnroll={(id) => onEnroll(id)}
        onBatchEnroll={handleBatchEnroll}
        onPageChange={onAvailablePageChange}
        onClearFilter={() => { setAvailableFilterSmers(new Set()); setAvailableYearFilter(new Set()); onAvailablePageChange(1); }}
        filterBar={
          <>
            <YearFilterBar years={availableYears} active={availableYearFilter} onToggle={(y) => toggle(availableYearFilter, setAvailableYearFilter, y, () => onAvailablePageChange(1))} />
            <SmerFilterBar smers={availableSmers} active={availableFilterSmers} onToggle={(s) => toggle(availableFilterSmers, setAvailableFilterSmers, s, () => onAvailablePageChange(1))} />
          </>
        }
      />

      <EnrolledStudentList
        pageStudents={enrolledPageStudents}
        filteredCount={filteredEnrolled.length}
        page={enrolledPage}
        totalPages={enrolledTotalPages}
        enrollLoading={enrollLoading}
        batchUnenrollLoading={batchUnenrollLoading}
        loadingEnrolled={loadingEnrolled}
        hasActiveFilter={enrolledFilterSmers.size > 0 || enrolledYearFilter.size > 0}
        onUnenroll={(id) => onUnenroll(id)}
        onBatchUnenroll={handleBatchUnenroll}
        onPageChange={onEnrolledPageChange}
        onClearFilter={() => { setEnrolledFilterSmers(new Set()); setEnrolledYearFilter(new Set()); onEnrolledPageChange(1); }}
        filterBar={
          <>
            <YearFilterBar years={enrolledYears} active={enrolledYearFilter} onToggle={(y) => toggle(enrolledYearFilter, setEnrolledYearFilter, y, () => onEnrolledPageChange(1))} />
            <SmerFilterBar smers={enrolledSmers} active={enrolledFilterSmers} onToggle={(s) => toggle(enrolledFilterSmers, setEnrolledFilterSmers, s, () => onEnrolledPageChange(1))} />
          </>
        }
      />
    </div>
  );
}
