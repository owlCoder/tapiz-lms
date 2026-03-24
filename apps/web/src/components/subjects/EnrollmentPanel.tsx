import { useState, useMemo } from "react";
import type { Student } from "../../models/Student";
import type { StudentSubject } from "../../models/StudentSubject";
import { Spinner } from "../ui/Spinner";
import { Skeleton } from "../ui/Skeleton";
import { Pagination } from "../shared/Pagination";
import { UserPlusIcon, UserMinusIcon } from "../icons/ActionIcons";
import { useTheme } from "../../hooks/useTheme";

const STUDENTS_PER_PAGE = 10;

// Smer color map — extend freely
const SMER_COLORS: Record<string, { bg: string; text: string }> = {
  PR:  { bg: "bg-blue-100",   text: "text-blue-700"   },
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
  onEnroll: (studentId: number) => void;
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
  onEnroll, onUnenroll,
}: Props) {
  const [availableFilterSmers, setAvailableFilterSmers] = useState<Set<string>>(new Set());
  const [enrolledFilterSmers, setEnrolledFilterSmers]   = useState<Set<string>>(new Set());

  // Unique smers
  const availableSmers = useMemo(() => [...new Set(availableStudents.map(s => s.smer))].sort(), [availableStudents]);
  const enrolledSmers  = useMemo(() => [...new Set(enrolledStudents.map(ss => ss.student.smer))].sort(), [enrolledStudents]);
  const { theme } = useTheme();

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
    ? availableStudents.filter(s => availableFilterSmers.has(s.smer))
    : availableStudents;

  const filteredEnrolled = enrolledFilterSmers.size > 0
    ? enrolledStudents.filter(ss => enrolledFilterSmers.has(ss.student.smer))
    : enrolledStudents;

  const availableTotalPages = Math.max(1, Math.ceil(filteredAvailable.length / STUDENTS_PER_PAGE));
  const enrolledTotalPages  = Math.max(1, Math.ceil(filteredEnrolled.length / STUDENTS_PER_PAGE));
  const availablePageStudents = filteredAvailable.slice((availablePage - 1) * STUDENTS_PER_PAGE, availablePage * STUDENTS_PER_PAGE);
  const enrolledPageStudents  = filteredEnrolled.slice((enrolledPage - 1) * STUDENTS_PER_PAGE, enrolledPage * STUDENTS_PER_PAGE);

  return (
    <div className="space-y-4">
      {/* Available students */}
      <div className="card">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-semibold text-gray-800">
            Dostupni studenti
            <span className="ml-2 text-xs font-normal text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{filteredAvailable.length}</span>
          </h3>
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
            <div className={`divide-y ${theme === "dark" ? " divide-gray-700" : " divide-gray-200"}`}>              {availablePageStudents.map((s) => {
                const { bg, text } = smerStyle(s.smer);
                return (
                  <div key={s.id} className="flex items-center justify-between py-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`shrink-0 text-[11px] font-bold px-1.5 py-0.5 rounded-full ${bg} ${text}`}>{s.smer}</span>
                      <span className="font-mono text-xs text-gray-400 shrink-0 w-14">{s.indexNumber}</span>
                      <span className="text-sm text-gray-900 truncate">{s.lastName} {s.firstName}</span>
                    </div>
                    <button onClick={() => onEnroll(s.id)} disabled={enrollLoading === s.id}
                      className="shrink-0 ml-2 flex items-center gap-1 text-xs font-medium text-primary-700 hover:bg-primary-50 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-50">
                      {enrollLoading === s.id ? <Spinner size={12} /> : <UserPlusIcon />}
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
                      <span className={`shrink-0 text-[11px] font-bold px-1.5 py-0.5 rounded-full ${bg} ${text}`}>{ss.student.smer}</span>
                      <span className="font-mono text-xs text-gray-400 shrink-0 w-14">{ss.student.indexNumber}</span>
                      <span className="text-sm font-medium text-gray-900 truncate">{ss.student.lastName} {ss.student.firstName}</span>
                    </div>
                    <button onClick={() => onUnenroll(ss.student.id)} disabled={enrollLoading === ss.student.id}
                      className="shrink-0 ml-2 flex items-center gap-1 text-xs font-medium text-red-600 hover:bg-red-50 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-50">
                      {enrollLoading === ss.student.id ? <Spinner size={12} /> : <UserMinusIcon />}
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
