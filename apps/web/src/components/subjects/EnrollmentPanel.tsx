// Two-column panel for enrolling and unenrolling students on a subject.
import { useState, useMemo } from "react";
import { Skeleton } from "../ui/feedback/Skeleton";
import { Pagination } from "../shared/Pagination";
import { UserPlus, UserMinus, UserCheck } from "../icons";
import { useTheme } from "../../hooks/useTheme";
import { Student } from "../../models/students/Student";
import { StudentSubject } from "../../models/students/StudentSubject";
import { smerStyle } from "../../config/smerConfig";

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

function SmerFilterBar({
  smers,
  active,
  onToggle,
}: {
  smers: string[];
  active: Set<string>;
  onToggle: (s: string) => void;
}) {
  if (smers.length <= 1) return null;
  return (
    <div className="flex flex-wrap gap-1.5 mb-1">
      {smers.map((s) => {
        const { bg, text } = smerStyle(s);
        const isActive = active.has(s);
        return (
          <button
            key={s}
            onClick={() => onToggle(s)}
            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border transition-all ${
              isActive
                ? `${bg} ${text} border-transparent`
                : "bg-white text-gray-400 border-gray-500 hover:border-gray-300"
            }`}
          >
            {s}
          </button>
        );
      })}
    </div>
  );
}

function YearFilterBar({
  years,
  active,
  onToggle,
}: {
  years: number[];
  active: Set<number>;
  onToggle: (year: number) => void;
}) {
  if (years.length <= 1) return null;
  return (
    <div className="flex flex-wrap gap-1.5 mb-2">
      {years.map((year) => {
        const isActive = active.has(year);
        return (
          <button
            key={year}
            onClick={() => onToggle(year)}
            className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold border transition-all ${
              isActive
                ? "bg-white text-primary-700 border-primary-700 hover:border-primary-800"
                : "bg-primary-100 text-primary-700 border-transparent"
            }`}
          >
            {year}
          </button>
        );
      })}
    </div>
  );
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
  const [enrolledFilterSmers, setEnrolledFilterSmers] = useState<Set<string>>(new Set());
  const [availableYearFilter, setAvailableYearFilter] = useState<Set<number>>(new Set());
  const [enrolledYearFilter, setEnrolledYearFilter] = useState<Set<number>>(new Set());
  const [batchLoading, setBatchLoading] = useState(false);
  const [batchUnenrollLoading, setBatchUnenrollLoading] = useState(false);
  const { theme } = useTheme();

  const sortedAvailableStudents = useMemo(
    () => [...availableStudents].sort((a, b) => a.indexNumber - b.indexNumber),
    [availableStudents],
  );
  const sortedEnrolledStudents = useMemo(
    () => [...enrolledStudents].sort((a, b) => a.student.indexNumber - b.student.indexNumber),
    [enrolledStudents],
  );

  const availableSmers = useMemo(
    () => [...new Set(sortedAvailableStudents.map((s) => s.smer))].sort(),
    [sortedAvailableStudents],
  );
  const enrolledSmers = useMemo(
    () => [...new Set(sortedEnrolledStudents.map((ss) => ss.student.smer))].sort(),
    [sortedEnrolledStudents],
  );
  const availableYears = useMemo(() => {
    const years = sortedAvailableStudents.map((s) => s.enrollmentYear);
    return [...new Set(years)].sort((a, b) => b - a);
  }, [sortedAvailableStudents]);
  const enrolledYears = useMemo(() => {
    const years = sortedEnrolledStudents.map((ss) => ss.student.enrollmentYear);
    return [...new Set(years)].sort((a, b) => b - a);
  }, [sortedEnrolledStudents]);

  const filteredAvailable = useMemo(() => {
    let f = sortedAvailableStudents;
    if (availableFilterSmers.size > 0) f = f.filter((s) => availableFilterSmers.has(s.smer));
    if (availableYearFilter.size > 0) f = f.filter((s) => availableYearFilter.has(s.enrollmentYear));
    return f;
  }, [sortedAvailableStudents, availableFilterSmers, availableYearFilter]);

  const filteredEnrolled = useMemo(() => {
    let f = sortedEnrolledStudents;
    if (enrolledFilterSmers.size > 0) f = f.filter((ss) => enrolledFilterSmers.has(ss.student.smer));
    if (enrolledYearFilter.size > 0) f = f.filter((ss) => enrolledYearFilter.has(ss.student.enrollmentYear));
    return f;
  }, [sortedEnrolledStudents, enrolledFilterSmers, enrolledYearFilter]);

  const availableTotalPages = Math.max(1, Math.ceil(filteredAvailable.length / STUDENTS_PER_PAGE));
  const enrolledTotalPages = Math.max(1, Math.ceil(filteredEnrolled.length / STUDENTS_PER_PAGE));
  const availablePageStudents = filteredAvailable.slice(
    (availablePage - 1) * STUDENTS_PER_PAGE,
    availablePage * STUDENTS_PER_PAGE,
  );
  const enrolledPageStudents = filteredEnrolled.slice(
    (enrolledPage - 1) * STUDENTS_PER_PAGE,
    enrolledPage * STUDENTS_PER_PAGE,
  );

  const toggleAvailableSmer = (s: string) => {
    setAvailableFilterSmers((prev) => {
      const next = new Set(prev);
      if (next.has(s)) { next.delete(s); } else { next.add(s); }
      onAvailablePageChange(1);
      return next;
    });
  };
  const toggleEnrolledSmer = (s: string) => {
    setEnrolledFilterSmers((prev) => {
      const next = new Set(prev);
      if (next.has(s)) { next.delete(s); } else { next.add(s); }
      onEnrolledPageChange(1);
      return next;
    });
  };
  const toggleAvailableYear = (year: number) => {
    setAvailableYearFilter((prev) => {
      const next = new Set(prev);
      if (next.has(year)) { next.delete(year); } else { next.add(year); }
      onAvailablePageChange(1);
      return next;
    });
  };
  const toggleEnrolledYear = (year: number) => {
    setEnrolledYearFilter((prev) => {
      const next = new Set(prev);
      if (next.has(year)) { next.delete(year); } else { next.add(year); }
      onEnrolledPageChange(1);
      return next;
    });
  };

  const handleBatchEnroll = async () => {
    const studentIds = availablePageStudents.map((s) => s.id);
    if (!studentIds.length) return;
    setBatchLoading(true);
    try { await onEnrollBulk(studentIds); } catch { void 0; }
    finally { setBatchLoading(false); }
  };

  const handleBatchUnenroll = async () => {
    const studentIds = enrolledPageStudents.map((ss) => ss.student.id);
    if (!studentIds.length) return;
    setBatchUnenrollLoading(true);
    try { for (const id of studentIds) await onUnenroll(id); } catch { void 0; }
    finally { setBatchUnenrollLoading(false); }
  };

  const dividerClass = `divide-y ${theme === "dark" ? "divide-gray-700" : "divide-gray-200"}`;

  return (
    <div className="space-y-4">
      {}
      <div className="card">
        <div className="flex items-center justify-between pb-2">
          <h3 className="flex text-sm font-semibold text-gray-800">
            <UserCheck className="mt-0.5 mr-1" size={16} />
            Dostupni studenti
            <span className="ml-2 text-xs font-normal text-primary-700 bg-primary-100 px-2 py-0.5 rounded-full">
              {filteredAvailable.length}
            </span>
          </h3>
          {availablePageStudents.length > 0 && (
            <button
              onClick={handleBatchEnroll}
              disabled={batchLoading || loadingEnrolled}
              className="flex items-center gap-1 text-xs font-medium text-primary-700 hover:bg-primary-50 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-50"
            >
              {<UserPlus className={batchLoading ? "animate-spin" : ""} />}
              <span>Upis prikazanih</span>
            </button>
          )}
        </div>
        {(availableFilterSmers.size > 0 || availableYearFilter.size > 0) && (
          <button
            onClick={() => { setAvailableFilterSmers(new Set()); setAvailableYearFilter(new Set()); onAvailablePageChange(1); }}
            className="text-xs text-primary-700 hover:text-primary-500 mb-2 ml-0.5"
          >
            Poništavanje filtera
          </button>
        )}
        <YearFilterBar years={availableYears} active={availableYearFilter} onToggle={toggleAvailableYear} />
        <SmerFilterBar smers={availableSmers} active={availableFilterSmers} onToggle={toggleAvailableSmer} />

        {loadingEnrolled ? (
          <div className="space-y-2 py-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center justify-between py-2">
                <div className="flex items-center gap-2 flex-1">
                  <Skeleton className="h-5 w-10 rounded-full shrink-0" />
                  <Skeleton className="h-3 w-12 shrink-0" />
                  <Skeleton className="h-4 w-32" />
                </div>
                <Skeleton className="h-7 w-14 rounded-lg shrink-0" />
              </div>
            ))}
          </div>
        ) : filteredAvailable.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">
            {availableFilterSmers.size > 0 || availableYearFilter.size > 0
              ? "Nema studenata za izabrane filtere."
              : "Svi aktivni studenti su već upisani."}
          </p>
        ) : (
          <>
            <div className={dividerClass}>
              {availablePageStudents.map((s) => {
                const { bg, text } = smerStyle(s.smer);
                return (
                  <div key={s.id} className="flex items-center justify-between py-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`px-1.5 py-0.5 rounded text-xs font-semibold mr-1 ${bg} ${text}`}>
                        {s.smer}&nbsp;{s.indexNumber}/{s.enrollmentYear}
                      </span>
                      <span className="text-sm text-gray-900 truncate">
                        {s.lastName} {s.firstName}
                      </span>
                    </div>
                    <button
                      onClick={() => onEnroll(s.id)}
                      disabled={enrollLoading === s.id || batchLoading}
                      className="shrink-0 ml-2 flex items-center gap-1 text-xs font-medium text-primary-700 hover:bg-primary-50 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                    >
                      {<UserPlus className={enrollLoading === s.id ? "animate-spin" : ""} />}
                      <span>Upiši</span>
                    </button>
                  </div>
                );
              })}
            </div>
            <Pagination page={availablePage} totalPages={availableTotalPages} onChange={onAvailablePageChange} />
          </>
        )}
      </div>

      {}
      <div className="card">
        <div className="flex items-center justify-between pb-2">
          <h3 className="flex text-sm font-semibold text-gray-800">
            <UserPlus className="mt-0.5 mr-1" size={16} />
            Upisani studenti
            <span className="ml-2 text-xs font-normal text-primary-700 bg-primary-100 px-2 py-0.5 rounded-full">
              {filteredEnrolled.length}
            </span>
          </h3>
          {enrolledPageStudents.length > 0 && (
            <button
              onClick={handleBatchUnenroll}
              disabled={batchUnenrollLoading || loadingEnrolled || enrollLoading !== null}
              className="flex items-center gap-1 text-xs font-medium text-red-600 hover:bg-red-50 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-50"
            >
              {<UserMinus className={batchUnenrollLoading ? "animate-spin" : ""} />}
              <span>Ispis&nbsp;prikazanih</span>
            </button>
          )}
        </div>
        {(enrolledFilterSmers.size > 0 || enrolledYearFilter.size > 0) && (
          <button
            onClick={() => { setEnrolledFilterSmers(new Set()); setEnrolledYearFilter(new Set()); onEnrolledPageChange(1); }}
            className="text-xs text-primary-700 hover:text-primary-500 mb-2 ml-0.5"
          >
            Poništivanje filtera
          </button>
        )}
        <YearFilterBar years={enrolledYears} active={enrolledYearFilter} onToggle={toggleEnrolledYear} />
        <SmerFilterBar smers={enrolledSmers} active={enrolledFilterSmers} onToggle={toggleEnrolledSmer} />

        {loadingEnrolled ? (
          <div className="space-y-2 py-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center justify-between py-2">
                <div className="flex items-center gap-2 flex-1">
                  <Skeleton className="h-5 w-10 rounded-full shrink-0" />
                  <Skeleton className="h-3 w-12 shrink-0" />
                  <Skeleton className="h-4 w-36" />
                </div>
                <Skeleton className="h-7 w-14 rounded-lg shrink-0" />
              </div>
            ))}
          </div>
        ) : filteredEnrolled.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">
            {enrolledFilterSmers.size > 0 || enrolledYearFilter.size > 0
              ? "Nema studenata za izabrane filtere."
              : "Nema upisanih studenata."}
          </p>
        ) : (
          <>
            <div className={dividerClass}>
              {enrolledPageStudents.map((ss) => {
                const { bg, text } = smerStyle(ss.student.smer);
                return (
                  <div key={ss.id} className="flex items-center justify-between py-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`px-1.5 py-0.5 rounded text-xs font-semibold mr-1 ${bg} ${text}`}>
                        {ss.student.smer}&nbsp;{ss.student.indexNumber}/{ss.student.enrollmentYear}
                      </span>
                      <span className="text-sm font-medium text-gray-900 truncate">
                        {ss.student.lastName} {ss.student.firstName}
                      </span>
                    </div>
                    <button
                      onClick={() => onUnenroll(ss.student.id)}
                      disabled={enrollLoading === ss.student.id}
                      className="shrink-0 ml-2 flex items-center gap-1 text-xs font-medium text-red-700 hover:bg-red-50 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                    >
                      {<UserMinus className={enrollLoading === ss.student.id ? "animate-spin" : ""} />}
                      <span>Ispiši</span>
                    </button>
                  </div>
                );
              })}
            </div>
            <Pagination page={enrolledPage} totalPages={enrolledTotalPages} onChange={onEnrolledPageChange} />
          </>
        )}
      </div>
    </div>
  );
}
