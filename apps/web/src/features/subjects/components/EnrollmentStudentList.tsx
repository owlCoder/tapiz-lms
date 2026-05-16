// Scrollable list of students with enroll/unenroll action buttons.
import { Pagination } from "../../../shared/components/shared/Pagination";
import { NoStudentsState } from "../../../shared/components/shared/NoStudentsState";
import { UserPlus, UserMinus, UserCheck } from "../../../shared/components/icons";
import { Student } from "../../../shared/models/Student";
import { StudentSubject } from "../../../shared/models/StudentSubject";
import { smerStyle } from "../../../config/smerConfig";
import { SkeletonRows } from "../../../shared/components/ui/skeleton/SkeletonLoaderRows";
import { Spinner } from "../../../shared/components/ui/feedback/Spinner";

// -- Available students list ----------------------------------------------------

interface AvailableProps {
  pageStudents: Student[];
  filteredCount: number;
  page: number;
  totalPages: number;
  enrollLoading: number | null;
  batchLoading: boolean;
  loadingEnrolled: boolean;
  hasActiveFilter: boolean;
  onEnroll: (id: number) => void;
  onBatchEnroll: () => void;
  onPageChange: (p: number) => void;
  onClearFilter: () => void;
  filterBar: React.ReactNode;
}

export function AvailableStudentList({
  pageStudents,
  filteredCount,
  page,
  totalPages,
  enrollLoading,
  batchLoading,
  loadingEnrolled,
  hasActiveFilter,
  onEnroll,
  onBatchEnroll,
  onPageChange,
  onClearFilter,
  filterBar,
}: AvailableProps) {
  return (
    <div className="card">
      <div className="flex items-center justify-between pb-2">
        <h3 className="flex text-sm font-semibold text-gray-800">
          <UserCheck className="mt-0.5 mr-1" size={16} />
          Dostupni
          {!loadingEnrolled && (
            <span className="ml-2 text-xs font-normal text-primary-700 bg-primary-100 px-2 py-0.5 rounded-full">
              {filteredCount}
            </span>
          )}
        </h3>
        {!loadingEnrolled && pageStudents.length > 0 && (
          <button
            onClick={onBatchEnroll}
            disabled={batchLoading || loadingEnrolled}
            className="flex items-center gap-1 text-xs font-medium text-primary-700 hover:bg-primary-50 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-50"
          >
            {batchLoading
              ? <Spinner />
              : <UserPlus />}
            <span>Upis prikazanih</span>
          </button>
        )}
      </div>

      {!loadingEnrolled && hasActiveFilter && (
        <button onClick={onClearFilter} className="text-xs text-primary-700 hover:text-primary-500 mb-2 ml-0.5">
          Poništavanje filtera
        </button>
      )}

      {!loadingEnrolled && filterBar}

      {loadingEnrolled ? (
        <SkeletonRows />
      ) : filteredCount === 0 ? (
        <NoStudentsState
          message={hasActiveFilter ? "Nema studenata za izabrane filtere." : "Svi aktivni studenti su vec upisani."}
          className="py-6"
        />
      ) : (
        <>
          <div className="">
            {pageStudents.map((s) => {
              const { bg, text } = smerStyle(s.smer);
              return (
                <>
                  <div key={s.id} className="flex items-center justify-between py-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`px-1.5 py-0.5 rounded text-xs font-semibold mr-1 ${bg} ${text}`}>
                        {s.smer}&nbsp;{s.indexNumber}/{s.enrollmentYear}
                      </span>
                      <span className="text-sm text-gray-900 truncate">{s.lastName} {s.firstName}</span>
                    </div>
                    <button
                      onClick={() => onEnroll(s.id)}
                      disabled={enrollLoading === s.id || batchLoading}
                      className="shrink-0 ml-2 flex items-center gap-1 text-xs font-medium text-primary-700 hover:bg-primary-50 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                    >
                      {enrollLoading === s.id
                        ? <Spinner />
                        : <UserPlus />}
                      <span>Upiši</span>
                    </button>
                  </div>
                  <hr className="border-t border-primary-200/30" />
                </>
              );
            })}
          </div>
          <Pagination page={page} totalPages={totalPages} onChange={onPageChange} />
        </>
      )}
    </div>
  );
}

// -- Enrolled students list -----------------------------------------------------

interface EnrolledProps {
  pageStudents: StudentSubject[];
  filteredCount: number;
  page: number;
  totalPages: number;
  enrollLoading: number | null;
  batchUnenrollLoading: boolean;
  loadingEnrolled: boolean;
  hasActiveFilter: boolean;
  onUnenroll: (id: number) => void;
  onBatchUnenroll: () => void;
  onPageChange: (p: number) => void;
  onClearFilter: () => void;
  filterBar: React.ReactNode;
}

export function EnrolledStudentList({
  pageStudents,
  filteredCount,
  page,
  totalPages,
  enrollLoading,
  batchUnenrollLoading,
  loadingEnrolled,
  hasActiveFilter,
  onUnenroll,
  onBatchUnenroll,
  onPageChange,
  onClearFilter,
  filterBar,
}: EnrolledProps) {
  return (
    <div className="card">
      <div className="flex items-center justify-between pb-2">
        <h3 className="flex text-sm font-semibold text-gray-800">
          <UserPlus className="mt-0.5 mr-1" size={16} />
          Upisani
          {!loadingEnrolled && (
            <span className="ml-2 text-xs font-normal text-primary-700 bg-primary-100 px-2 py-0.5 rounded-full">
              {filteredCount}
            </span>
          )}
        </h3>
        {!loadingEnrolled && pageStudents.length > 0 && (
          <button
            onClick={onBatchUnenroll}
            disabled={batchUnenrollLoading || loadingEnrolled || enrollLoading !== null}
            className="inline-flex items-center gap-1 font-(--font-mono) text-xs text-warn border border-warn px-2.5 py-1.5 hover:bg-warn/10 transition-colors disabled:opacity-50"
          >
            {batchUnenrollLoading
              ? <Spinner color="border-warn" />
              : <UserMinus />}
            <span>Ispis&nbsp;prikazanih</span>
          </button>
        )}
      </div>

      {!loadingEnrolled && hasActiveFilter && (
        <button onClick={onClearFilter} className="text-xs text-primary-700 hover:text-primary-500 mb-2 ml-0.5">
          Poništivanje filtera
        </button>
      )}

      {!loadingEnrolled && filterBar}

      {loadingEnrolled ? (
        <SkeletonRows />
      ) : filteredCount === 0 ? (
        <NoStudentsState
          message={hasActiveFilter ? "Nema studenata za izabrane filtere." : "Nema upisanih studenata."}
          className="py-6"
        />
      ) : (
        <>
          <div>
            {pageStudents.map((ss) => {
              const { bg, text } = smerStyle(ss.student.smer);
              return (
                <>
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
                      className="shrink-0 ml-2 inline-flex items-center gap-1 font-(--font-mono) text-xs text-warn border border-warn px-2.5 py-1.5 hover:bg-warn/10 transition-colors disabled:opacity-50"
                    >
                      {enrollLoading === ss.student.id
                        ? <Spinner color="border-warn" />
                        : <UserMinus />}
                      <span>Ispiši</span>
                    </button>
                  </div>
                  <hr className="border-t border-primary-200/30" />
                </>
              );
            })}
          </div>
          <Pagination page={page} totalPages={totalPages} onChange={onPageChange} />
        </>
      )}
    </div>
  );
}
