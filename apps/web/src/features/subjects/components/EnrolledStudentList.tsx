import { useTranslation } from "react-i18next";
import { Pagination } from "../../../shared/components/shared/Pagination";
import { NoStudentsState } from "../../../shared/components/shared/NoStudentsState";
import { UserPlus, UserMinus } from "../../../shared/components/icons";
import { StudentSubject } from "../../../shared/models/StudentSubject";
import { smerStyle } from "../../../config/smerConfig";
import { SkeletonRows } from "../../../shared/components/ui/skeleton/SkeletonLoaderRows";
import { Spinner } from "../../../shared/components/ui/feedback/Spinner";
import { SearchInput } from "../../../shared/components/shared/SearchInput";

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
  searchValue: string;
  onSearchChange: (value: string) => void;
}

export function EnrolledStudentList({
  pageStudents, filteredCount, page, totalPages, enrollLoading,
  batchUnenrollLoading, loadingEnrolled, hasActiveFilter,
  onUnenroll, onBatchUnenroll, onPageChange, onClearFilter, filterBar, searchValue, onSearchChange,
}: EnrolledProps) {
  const { t } = useTranslation("subjects");
  return (
    <div className="card">
      <div className="flex items-center justify-between pb-2">
        <h3 className="flex text-sm font-semibold text-gray-800">
          <UserPlus className="mt-0.5 mr-1" size={16} />
          {t("enrollment.enrolledTitle")}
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
            {batchUnenrollLoading ? <Spinner color="border-warn" /> : <UserMinus />}
            <span>{t("enrollment.unenrollVisible")}</span>
          </button>
        )}
      </div>

      {!loadingEnrolled && hasActiveFilter && (
        <button onClick={onClearFilter} className="text-xs text-primary-700 hover:text-primary-500 mb-2 ml-0.5">
          {t("enrollment.clearFilter")}
        </button>
      )}

      {!loadingEnrolled && filterBar}
      {!loadingEnrolled && (
        <div className="mt-2">
          <SearchInput value={searchValue} onChange={onSearchChange} placeholder={t("enrollment.searchPlaceholder", "Pretraga")} />
        </div>
      )}

      {loadingEnrolled ? (
        <SkeletonRows />
      ) : filteredCount === 0 ? (
        <NoStudentsState
          message={hasActiveFilter ? t("enrollment.emptyFiltered") : t("enrollment.emptyEnrolled")}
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
                      {enrollLoading === ss.student.id ? <Spinner color="border-warn" /> : <UserMinus />}
                      <span>{t("enrollment.unenroll")}</span>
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
