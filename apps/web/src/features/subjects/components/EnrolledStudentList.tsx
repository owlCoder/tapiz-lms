import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pagination } from "../../../shared/components/shared/Pagination";
import { NoStudentsState } from "../../../shared/components/shared/NoStudentsState";
import { ConfirmDialog, UserPlus, UserMinus } from "@tapizlabs/ui";
import { StudentSubject } from "../../../shared/models/StudentSubject";
import { smerStyle } from "../../../config/smerConfig";
import { SkeletonRows } from "../../../shared/components/ui/skeleton/SkeletonLoaderRows";
import { Spinner } from "@tapizlabs/ui";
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
  // Detaches every student on the page at once, which cannot be undone in bulk, and the button
  // sits beside the filter/pagination controls where a misclick is easy.
  const [confirmBatch, setConfirmBatch] = useState(false);
  return (
    <div className="card">
      <div className="flex items-center justify-between pb-2">
        <h3 className="flex text-sm font-semibold text-txt-1">
          <UserPlus className="mt-0.5 mr-1" size={16} />
          {t("enrollment.enrolledTitle")}
          {!loadingEnrolled && (
            <span className="ml-2 text-xs font-normal text-txt-2 bg-(--tapiz-bg-surface-muted) px-2 py-0.5 rounded-full">
              {filteredCount}
            </span>
          )}
        </h3>
        {!loadingEnrolled && pageStudents.length > 0 && (
          <button
            onClick={() => setConfirmBatch(true)}
            disabled={batchUnenrollLoading || loadingEnrolled || enrollLoading !== null}
            className="inline-flex items-center gap-1 rounded-sm text-xs font-medium text-warn border border-warn px-2.5 py-1 hover:bg-warn/10 transition-colors disabled:opacity-50"
          >
            {batchUnenrollLoading ? <Spinner color="border-warn" /> : <UserMinus size={14} />}
            <span>{t("enrollment.unenrollVisible")}</span>
          </button>
        )}
      </div>

      {!loadingEnrolled && hasActiveFilter && (
        <button onClick={onClearFilter} className="text-xs text-primary-300 hover:text-primary-500 mb-2 ml-0.5 transition-colors">
          {t("enrollment.clearFilter")}
        </button>
      )}

      {!loadingEnrolled && filterBar}
      {!loadingEnrolled && (
        <div className="mt-2">
          <SearchInput value={searchValue} onChange={onSearchChange} placeholder={t("enrollment.searchPlaceholder")} />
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
                      <span className="text-sm font-medium text-txt-1 truncate">
                        {ss.student.lastName} {ss.student.firstName}
                      </span>
                    </div>
                    <button
                      onClick={() => onUnenroll(ss.student.id)}
                      disabled={enrollLoading === ss.student.id}
                      className="shrink-0 ml-2 inline-flex items-center gap-1 rounded-sm text-xs font-medium text-warn border border-warn px-2.5 py-1 hover:bg-warn/10 transition-colors disabled:opacity-50"
                    >
                      {enrollLoading === ss.student.id ? <Spinner color="border-warn" /> : <UserMinus size={14} />}
                      <span>{t("enrollment.unenroll")}</span>
                    </button>
                  </div>
                  <hr className="border-t border-primary-300/25/30" />
                </>
              );
            })}
          </div>
          <Pagination page={page} totalPages={totalPages} onChange={onPageChange} />
        </>
      )}

      {confirmBatch && (
        <ConfirmDialog
          title={t("enrollment.unenrollVisibleConfirmTitle", { count: pageStudents.length })}
          description={t("enrollment.unenrollVisibleConfirmDescription")}
          confirmLabel={t("enrollment.unenrollVisible")}
          danger
          icon={<UserMinus size={16} />}
          onConfirm={() => { onBatchUnenroll(); setConfirmBatch(false); }}
          onCancel={() => setConfirmBatch(false)}
        />
      )}
    </div>
  );
}

