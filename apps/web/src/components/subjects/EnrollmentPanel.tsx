import type { Student } from "../../models/Student";
import type { StudentSubject } from "../../models/StudentSubject";
import { Spinner } from "../ui/Spinner";
import { Pagination } from "../shared/Pagination";
import { UserPlusIcon, UserMinusIcon } from "../icons/ActionIcons";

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
  onEnroll: (studentId: number) => void;
  onUnenroll: (studentId: number) => void;
}

export function EnrollmentPanel({
  availableStudents, enrolledStudents, enrollLoading, loadingEnrolled,
  availablePage, enrolledPage, subjectName,
  onAvailablePageChange, onEnrolledPageChange,
  onEnroll, onUnenroll,
}: Props) {
  const availableTotalPages = Math.max(1, Math.ceil(availableStudents.length / STUDENTS_PER_PAGE));
  const enrolledTotalPages = Math.max(1, Math.ceil(enrolledStudents.length / STUDENTS_PER_PAGE));
  const availablePageStudents = availableStudents.slice((availablePage - 1) * STUDENTS_PER_PAGE, availablePage * STUDENTS_PER_PAGE);
  const enrolledPageStudents = enrolledStudents.slice((enrolledPage - 1) * STUDENTS_PER_PAGE, enrolledPage * STUDENTS_PER_PAGE);

  return (
    <div className="space-y-4">
      {/* Available students */}
      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-gray-800">
            Dostupni studenti
            <span className="ml-2 text-xs font-normal text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{availableStudents.length}</span>
          </h3>
        </div>
        {loadingEnrolled ? (
          <div className="text-center py-6"><Spinner className="mx-auto" /></div>
        ) : availableStudents.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">Svi aktivni studenti su već upisani.</p>
        ) : (
          <>
            <div className="divide-y divide-gray-50">
              {availablePageStudents.map((s) => (
                <div key={s.id} className="flex items-center justify-between py-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-xs text-gray-400 shrink-0 w-16">{s.indexNumber}</span>
                    <span className="text-sm text-gray-900 truncate">{s.lastName} {s.firstName}</span>
                  </div>
                  <button onClick={() => onEnroll(s.id)} disabled={enrollLoading === s.id}
                    className="shrink-0 ml-2 flex items-center gap-1 text-xs font-medium text-primary-700 hover:bg-primary-50 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-50">
                    {enrollLoading === s.id ? <Spinner size={12} /> : <UserPlusIcon />}
                    <span>Upiši</span>
                  </button>
                </div>
              ))}
            </div>
            <Pagination page={availablePage} totalPages={availableTotalPages} onChange={onAvailablePageChange} />
          </>
        )}
      </div>

      {/* Enrolled students */}
      <div className="card">
        <h3 className="text-sm font-semibold text-gray-800 mb-3">
          Upisani — <span className="text-primary-700">{subjectName}</span>
          <span className="ml-2 text-xs font-normal text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{enrolledStudents.length}</span>
        </h3>
        {loadingEnrolled ? (
          <div className="text-center py-6"><Spinner className="mx-auto" /></div>
        ) : enrolledStudents.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">Nema upisanih studenata.</p>
        ) : (
          <>
            <div className="divide-y divide-gray-50">
              {enrolledPageStudents.map((ss) => (
                <div key={ss.id} className="flex items-center justify-between py-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-xs text-gray-400 shrink-0 w-16">{ss.student.indexNumber}</span>
                    <span className="text-sm font-medium text-gray-900 truncate">{ss.student.lastName} {ss.student.firstName}</span>
                  </div>
                  <button onClick={() => onUnenroll(ss.student.id)} disabled={enrollLoading === ss.student.id}
                    className="shrink-0 ml-2 flex items-center gap-1 text-xs font-medium text-red-600 hover:bg-red-50 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-50">
                    {enrollLoading === ss.student.id ? <Spinner size={12} /> : <UserMinusIcon />}
                    <span>Otpiši</span>
                  </button>
                </div>
              ))}
            </div>
            <Pagination page={enrolledPage} totalPages={enrolledTotalPages} onChange={onEnrolledPageChange} />
          </>
        )}
      </div>
    </div>
  );
}
