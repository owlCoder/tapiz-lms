import { useState, useMemo } from "react";
import { Spinner } from "../ui/feedback/Spinner";
import { Skeleton } from "../ui/feedback/Skeleton";
import { Pagination } from "../shared/Pagination";
import { UserPlus, UserMinus } from "../icons";
import { useTheme } from "../../hooks/useTheme";
import { Student } from "../../models/students/Student";
import { StudentSubject } from "../../models/students/StudentSubject";

const STUDENTS_PER_PAGE = 10;

// Smer color map — extend freely
const SMER_COLORS: Record<string, { bg: string; text: string }> = {
  PR:  { bg: "bg-primary-100",   text: "text-primary-700"   },
  SI:  { bg: "bg-purple-100", text: "text-purple-700" },
  IE:  { bg: "bg-emerald-100",text: "text-emerald-700"},
  RT:  { bg: "bg-orange-100", text: "text-orange-700" },
  EE:  { bg: "bg-yellow-100", text: "text-yellow-700" },
  RN:  { bg: "bg-pink-100",   text: "text-pink-700"   },
};
function smerStyle(smer: string) {
  return SMER_COLORS[smer] ?? { bg: "bg-gray-100", text: "text-gray-600" };
}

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

function SmerFilterBar({ smers, active, onToggle }: { smers: string[]; active: Set<string>; onToggle: (s: string) => void }) {
  if (smers.length <= 1) return null;
  return (
    <div className="flex flex-wrap gap-1.5 mb-3">
      {smers.map(s => {
        const { bg, text } = smerStyle(s);
        const isActive = active.has(s);
        return (
          <button
            key={s}
            onClick={() => onToggle(s)}
            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border transition-all ${isActive ? `${bg} ${text} border-transparent` : "bg-white text-gray-400 border-gray-500 hover:border-gray-300"}`}
          >
            {s}
          </button>
        );
      })}
    </div>
  );
}

export function EnrollmentPanel({
  availableStudents, enrolledStudents, enrollLoading, loadingEnrolled,
  availablePage, enrolledPage, subjectName,
  onAvailablePageChange, onEnrolledPageChange,
  onEnroll, onEnrollBulk, onUnenroll,
}: Props) {
  const [availableFilterSmers, setAvailableFilterSmers] = useState<Set<string>>(new Set());
  const [enrolledFilterSmers, setEnrolledFilterSmers]   = useState<Set<string>>(new Set());
  const [batchLoading, setBatchLoading] = useState(false); // for "enroll all"
  const [batchUnenrollLoading, setBatchUnenrollLoading] = useState(false); // for "unenroll all"
  const { theme } = useTheme();

  // Sort available students by index number (ascending)
  const sortedAvailableStudents = useMemo(() => {
    return [...availableStudents].sort((a, b) => a.indexNumber - b.indexNumber);
  }, [availableStudents]);

  // Sort enrolled students by student.indexNumber (ascending)
  const sortedEnrolledStudents = useMemo(() => {
    return [...enrolledStudents].sort((a, b) => a.student.indexNumber - b.student.indexNumber);
  }, [enrolledStudents]);

  // Unique smers (based on sorted arrays)
  const availableSmers = useMemo(() => [...new Set(sortedAvailableStudents.map(s => s.smer))].sort(), [sortedAvailableStudents]);
  const enrolledSmers  = useMemo(() => [...new Set(sortedEnrolledStudents.map(ss => ss.student.smer))].sort(), [sortedEnrolledStudents]);

  const toggleAvailableSmer = (s: string) => {
    setAvailableFilterSmers(prev => {
      const next = new Set(prev);
      if (next.has(s)) { next.delete(s); } else { next.add(s); }
      onAvailablePageChange(1);
      return next;
    });
  };
  const toggleEnrolledSmer = (s: string) => {
    setEnrolledFilterSmers(prev => {
      const next = new Set(prev);
      if (next.has(s)) { next.delete(s); } else { next.add(s); }
      onEnrolledPageChange(1);
      return next;
    });
  };

  const filteredAvailable = availableFilterSmers.size > 0
    ? sortedAvailableStudents.filter(s => availableFilterSmers.has(s.smer))
    : sortedAvailableStudents;

  const filteredEnrolled = enrolledFilterSmers.size > 0
    ? sortedEnrolledStudents.filter(ss => enrolledFilterSmers.has(ss.student.smer))
    : sortedEnrolledStudents;

  const availableTotalPages = Math.max(1, Math.ceil(filteredAvailable.length / STUDENTS_PER_PAGE));
  const enrolledTotalPages  = Math.max(1, Math.ceil(filteredEnrolled.length / STUDENTS_PER_PAGE));
  const availablePageStudents = filteredAvailable.slice((availablePage - 1) * STUDENTS_PER_PAGE, availablePage * STUDENTS_PER_PAGE);
  const enrolledPageStudents  = filteredEnrolled.slice((enrolledPage - 1) * STUDENTS_PER_PAGE, enrolledPage * STUDENTS_PER_PAGE);

  // Batch enroll: send all IDs in a single request
  const handleBatchEnroll = async () => {
    const studentIds = availablePageStudents.map(s => s.id);
    if (studentIds.length === 0) return;

    setBatchLoading(true);
    try {
      await onEnrollBulk(studentIds);
    } catch (error) {
      console.error("Batch enroll failed", error);
    } finally {
      setBatchLoading(false);
    }
  };

  // Batch unenroll: unenroll all students currently shown on the enrolled page
  const handleBatchUnenroll = async () => {
    const studentIds = enrolledPageStudents.map(ss => ss.student.id);
    if (studentIds.length === 0) return;

    setBatchUnenrollLoading(true);
    try {
      for (const id of studentIds) {
        await onUnenroll(id); // sequential to avoid overwhelming the backend
      }
    } catch (error) {
      console.error("Batch unenroll failed", error);
    } finally {
      setBatchUnenrollLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Available students */}
      <div className="card">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-semibold text-gray-800">
            Dostupni studenti
            <span className="ml-2 text-xs font-normal text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{filteredAvailable.length}</span>
          </h3>
          {availablePageStudents.length > 0 && (
            <button
              onClick={handleBatchEnroll}
              disabled={batchLoading || loadingEnrolled}
              className="flex items-center gap-1 text-xs font-medium text-primary-700 hover:bg-blue-50 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-50"
            >
              {batchLoading ? <Spinner size={12} /> : <UserPlus />}
              <span>Upiši sve</span>
            </button>
          )}
        </div>
        <SmerFilterBar smers={availableSmers} active={availableFilterSmers} onToggle={toggleAvailableSmer} />
        {loadingEnrolled ? (
          <div className="space-y-2 py-2">
            {[0, 1, 2, 3].map(i => (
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
            {availableFilterSmers.size > 0 ? "Nema studenata za izabrani smer." : "Svi aktivni studenti su već upisani."}
          </p>
        ) : (
          <>
            <div className={`divide-y ${theme === "dark" ? " divide-gray-700" : " divide-gray-200"}`}>
              {availablePageStudents.map((s) => {
                const { bg, text } = smerStyle(s.smer);
                return (
                  <div key={s.id} className="flex items-center justify-between py-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`px-1.5 py-0.5 bg-primary-50 rounded text-xs font-semibold mr-1 ${bg} ${text}`}>{s.smer}&nbsp;{s.indexNumber}/{s.enrollmentYear}</span>
                      <span className="text-sm text-gray-900 truncate">{s.lastName} {s.firstName}</span>
                    </div>
                    <button onClick={() => onEnroll(s.id)} disabled={enrollLoading === s.id || batchLoading}
                      className="shrink-0 ml-2 flex items-center gap-1 text-xs font-medium text-primary-700 hover:bg-blue-50 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-50">
                      {enrollLoading === s.id ? <Spinner size={12} /> : <UserPlus />}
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

      {/* Enrolled students */}
      <div className="card">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-semibold text-gray-800">
            Upisani — <span className="text-primary-700">{subjectName}</span>
            <span className="ml-2 text-xs font-normal text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{filteredEnrolled.length}</span>
          </h3>
          {/* Unenroll All button */}
          {enrolledPageStudents.length > 0 && (
            <button
              onClick={handleBatchUnenroll}
              disabled={batchUnenrollLoading || loadingEnrolled || enrollLoading !== null}
              className="flex items-center gap-1 text-xs font-medium text-red-600 hover:bg-red-50 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-50"
            >
              {batchUnenrollLoading ? <Spinner size={12} /> : <UserMinus />}
              <span>Ispiši&nbsp;sve</span>
            </button>
          )}
        </div>
        <SmerFilterBar smers={enrolledSmers} active={enrolledFilterSmers} onToggle={toggleEnrolledSmer} />
        {loadingEnrolled ? (
          <div className="space-y-2 py-2">
            {[0, 1, 2, 3].map(i => (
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
            {enrolledFilterSmers.size > 0 ? "Nema studenata za izabrani smer." : "Nema upisanih studenata."}
          </p>
        ) : (
          <>
            <div className={`divide-y ${theme === "dark" ? " divide-gray-700" : " divide-gray-200"}`}>
              {enrolledPageStudents.map((ss) => {
                const { bg, text } = smerStyle(ss.student.smer);
                return (
                  <div key={ss.id} className="flex items-center justify-between py-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`px-1.5 py-0.5 bg-primary-50 rounded text-xs font-semibold mr-1 ${bg} ${text}`}>{ss.student.smer}&nbsp;{ss.student.indexNumber}/{ss.student.enrollmentYear}</span>
                      <span className="text-sm font-medium text-gray-900 truncate">{ss.student.lastName} {ss.student.firstName}</span>
                    </div>
                    <button onClick={() => onUnenroll(ss.student.id)} disabled={enrollLoading === ss.student.id}
                      className="shrink-0 ml-2 flex items-center gap-1 text-xs font-medium text-red-600 hover:bg-red-50 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-50">
                      {enrollLoading === ss.student.id ? <Spinner size={12} /> : <UserMinus />}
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