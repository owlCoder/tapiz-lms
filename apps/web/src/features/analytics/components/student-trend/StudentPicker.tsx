import { User, CheckCircle } from "@tapizlabs/ui";
import { Pagination } from "../../../../shared/components/shared/Pagination";
import { Skeleton } from "@tapizlabs/ui";
import type { Student } from "../../../../shared/models/Student";
import { UserInitialsAvatar } from "../../../../shared/components/layout/avatar/UserInitialsAvatar";
import { SkeletonTable } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

export interface StudentPickerProps {
  students: Student[];
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  selectedStudentId: number | null;
  onSelectStudent: (id: number) => void;
  loading: boolean;
}

export function StudentPicker({
  students,
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  selectedStudentId,
  onSelectStudent,
  loading,
}: StudentPickerProps) {
  const { t } = useNamespace('subjects');
  return (
    <div className="space-y-3">
      {loading ? (
        <>
          <Skeleton className="h-3 w-32" />
          <div className="rounded-md border border-border overflow-hidden divide-y divide-border">
            <SkeletonTable rows={5} cols={3} />
          </div>
        </>
      ) : (
        <>
          <div className="kicker text-txt-4">
            {t("trendPage.pickerShown", { shown: students.length, total: totalItems })}
          </div>
          <div className="max-h-80 overflow-y-auto rounded-md border border-border divide-y divide-border">
            {students.map((s) => (
              <button
                key={s.id}
                onClick={() => onSelectStudent(s.id)}
                className={`w-full text-left px-3 py-2.5 transition-colors ${selectedStudentId === s.id
                  ? "bg-ink-300"
                  : "bg-ink-200 hover:bg-ink-300"
                  }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <UserInitialsAvatar firstName={s.firstName} lastName={s.lastName} size="sm" />
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-semibold text-txt-1 truncate">
                        {s.lastName} {s.firstName}
                      </span>
                      <span className="text-[11px] text-txt-4">
                        {s.smer} {s.indexNumber}/{s.enrollmentYear}
                      </span>
                    </div>
                  </div>
                  {selectedStudentId === s.id && (
                    <CheckCircle size={14} className="text-primary-300 shrink-0" />
                  )}
                </div>
              </button>
            ))}
            {students.length === 0 && (
              <div className="flex flex-col items-center justify-center py-8 text-txt-4">
                <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-tint-lavender text-primary-300"><User size={18} /></span>
                <p className="text-xs text-txt-3">{t("trendPage.pickerEmpty")}</p>
              </div>
            )}
          </div>
          {totalPages > 1 && (
            <Pagination
              page={currentPage}
              totalPages={totalPages}
              onChange={onPageChange}
              totalItems={totalItems}
              pageSize={pageSize}
            />
          )}
        </>
      )}
    </div>
  );
}
