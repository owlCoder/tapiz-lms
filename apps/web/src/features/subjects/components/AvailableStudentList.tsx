import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Pagination } from "../../../shared/components/shared/Pagination";
import { NoStudentsState } from "../../../shared/components/shared/NoStudentsState";
import { UserPlus, UserCheck } from "@tapizlabs/ui";
import { Student } from "../../../shared/models/Student";
import { smerStyle } from "../../../config/smerConfig";
import { SkeletonRows } from "../../../shared/components/ui/skeleton/SkeletonLoaderRows";
import { Spinner } from "@tapizlabs/ui";
import { SearchInput } from "../../../shared/components/shared/SearchInput";
import { matchesQuery } from "../../../utils/search";
import { useDebounce } from "../../../shared/hooks/useDebounce";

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
  searchValue: string;
  onSearchChange: (value: string) => void;
}

export function AvailableStudentList({
  pageStudents, filteredCount, page, totalPages, enrollLoading,
  batchLoading, loadingEnrolled, hasActiveFilter,
  onEnroll, onBatchEnroll, onPageChange, onClearFilter, filterBar, searchValue, onSearchChange,
}: AvailableProps) {
  const { t } = useTranslation("subjects");
  const debouncedSearch = useDebounce(searchValue, 1500);
  const visibleStudents = useMemo(() => {
    const q = debouncedSearch.trim();
    if (!q) return pageStudents;
    return pageStudents.filter((s) =>
      matchesQuery(
        q,
        `${s.lastName} ${s.firstName}`,
        `${s.firstName} ${s.lastName}`,
        `${s.smer} ${s.indexNumber}/${s.enrollmentYear}`,
        `${s.smer}${s.indexNumber}/${s.enrollmentYear}`,
        String(s.indexNumber),
        s.smer,
      )
    );
  }, [pageStudents, debouncedSearch]);
  return (
    <div className="card">
      <div className="flex items-center justify-between pb-2">
        <h3 className="flex text-sm font-semibold text-txt-1">
          <UserCheck className="mt-0.5 mr-1" size={16} />
          {t("enrollment.availableTitle")}
          {!loadingEnrolled && (
            <span className="ml-2 text-xs font-normal text-txt-2 bg-(--tapiz-bg-surface-muted) px-2 py-0.5 rounded-full">
              {filteredCount}
            </span>
          )}
        </h3>
        {!loadingEnrolled && pageStudents.length > 0 && (
          <button
            onClick={onBatchEnroll}
            disabled={batchLoading || loadingEnrolled}
            className="flex items-center gap-1 text-xs font-medium text-txt-2 hover:bg-(--tapiz-bg-surface-muted) px-2.5 py-1 rounded-sm transition-colors disabled:opacity-50"
          >
            {batchLoading ? <Spinner /> : <UserPlus size={14} />}
            <span>{t("enrollment.enrollVisible")}</span>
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
      ) : visibleStudents.length === 0 ? (
        <NoStudentsState
          message={debouncedSearch.trim() ? t("enrollment.emptyFiltered") : hasActiveFilter ? t("enrollment.emptyFiltered") : t("enrollment.emptyAvailable")}
          className="py-6"
        />
      ) : (
        <>
          <div className="">
            {visibleStudents.map((s) => {
              const { bg, text } = smerStyle(s.smer);
              return (
                <>
                  <div key={s.id} className="flex items-center justify-between py-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`px-1.5 py-0.5 rounded text-xs font-semibold mr-1 ${bg} ${text}`}>
                        {s.smer}&nbsp;{s.indexNumber}/{s.enrollmentYear}
                      </span>
                      <span className="text-sm text-txt-1 truncate">{s.lastName} {s.firstName}</span>
                    </div>
                    <button
                      onClick={() => onEnroll(s.id)}
                      disabled={enrollLoading === s.id || batchLoading}
                      className="shrink-0 ml-2 flex items-center gap-1 text-xs font-medium text-txt-2 hover:bg-(--tapiz-bg-surface-muted) px-2.5 py-1 rounded-sm transition-colors disabled:opacity-50"
                    >
                      {enrollLoading === s.id ? <Spinner /> : <UserPlus size={14} />}
                      <span>{t("enrollment.enroll")}</span>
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
    </div>
  );
}

