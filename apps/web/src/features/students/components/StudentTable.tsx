// Table of registered students with edit and password-reset actions.
import { memo, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Edit, Refresh } from "../../../shared/components/icons";
import { Pagination } from "../../../shared/components/shared/Pagination";
import { NoStudentsState } from "../../../shared/components/shared/NoStudentsState";
import { Student } from "../../../shared/models/Student";
import { StatusBadge } from "../../../shared/components/ui/feedback/StatusBadge";
import { Spinner } from "../../../shared/components/ui/feedback/Spinner";
import { DataTable } from "../../../shared/components/ui/table";
import type { Column } from "../../../shared/components/ui/table";

interface Props {
  students: Student[];
  resetting: number | null;
  onResetRequest: (student: Student) => void;
  onEditRequest: (student: Student) => void;
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  showPagination?: boolean;
  sortField?: string;
  sortDir?: "asc" | "desc";
  onSort?: (field: string) => void;
}

const INDEX_PILL =
  "inline-block whitespace-nowrap border border-primary-300/20 bg-primary-300/5 px-1.5 py-0.5 font-mono text-[10px] font-bold text-primary-300";

export const StudentTable = memo(function StudentTable({
  students,
  resetting,
  onResetRequest,
  onEditRequest,
  page,
  pageSize,
  totalItems,
  onPageChange,
  showPagination = true,
  sortField,
  sortDir,
  onSort,
}: Props) {
  const { t } = useTranslation("subjects");
  const totalPages = Math.ceil(totalItems / pageSize);

  const columns = useMemo<Column<Student>[]>(
    () => [
      {
        id: "indexNumber",
        header: t("students.table.index"),
        sortable: true,
        cell: (s) => (
          <span className={INDEX_PILL}>
            {s.smer} {s.indexNumber}/{s.enrollmentYear}
          </span>
        ),
      },
      {
        id: "lastName",
        header: t("students.table.name"),
        sortable: true,
        cell: (s) => (
          <>
            <span className="font-semibold text-txt-1">{s.lastName} {s.firstName}</span>
            <p className="mt-0.5 break-all font-mono text-[10px] text-txt-3 lg:hidden">{s.email}</p>
          </>
        ),
      },
      {
        id: "email",
        header: "Email",
        className: "hidden lg:table-cell break-all font-mono text-[10px] text-txt-3",
        cell: (s) => s.email,
      },
      {
        id: "grupa",
        header: t("students.table.group"),
        sortable: true,
        className: "hidden xl:table-cell",
        cell: (s) =>
          s.grupa != null ? (
            <span className="border border-primary-300/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-primary-300">
              G{s.grupa}
            </span>
          ) : (
            <span className="text-txt-4">—</span>
          ),
      },
    ],
    [t],
  );

  const serverSort = useMemo(
    () =>
      onSort
        ? { field: sortField ?? "", dir: sortDir ?? "asc", onSort }
        : undefined,
    [onSort, sortField, sortDir],
  );

  const footer =
    showPagination && totalPages > 1 ? (
      <div className="border-t border-border px-4 py-2.5">
        <Pagination
          page={page}
          totalPages={totalPages}
          onChange={onPageChange}
          totalItems={totalItems}
          pageSize={pageSize}
        />
      </div>
    ) : undefined;

  return (
    <DataTable<Student>
      data={students}
      columns={columns}
      rowKey={(s) => String(s.id)}
      emptyState={<NoStudentsState message={t("students.table.empty")} />}
      serverSort={serverSort}
      rowActions={(s) => (
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <button
            onClick={() => onEditRequest(s)}
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap border border-primary-300/20 px-2.5 py-1 text-[11px] font-semibold text-primary-300 transition-colors hover:bg-primary-300/10"
          >
            <Edit size={13} />
            {t("students.table.editData")}
          </button>
          <button
            onClick={() => onResetRequest(s)}
            disabled={resetting === s.id}
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap border border-good/30 px-2.5 py-1 text-[11px] font-semibold text-good transition-colors hover:bg-good/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {resetting === s.id ? <Spinner color="border-current" /> : <Refresh size={13} />}
            {t("students.table.resetPassword")}
          </button>
        </div>
      )}
      mobileCard={(s) => (
        <div className="flex flex-col gap-2 border-b border-border p-3.5">
          <div className="flex items-start justify-between">
            <div>
              <div className="mb-1 font-mono text-[10px]">
                <span className={INDEX_PILL}>
                  {s.smer} {s.indexNumber}/{s.enrollmentYear}
                </span>
              </div>
              <div className="mb-0.5 font-semibold text-txt-1">{s.lastName} {s.firstName}</div>
              <div className="break-all font-mono text-[10px] text-txt-3">{s.email}</div>
              {s.grupa != null && (
                <div className="mt-0.5 font-mono text-[10px] text-primary-300">
                  {t("students.table.groupLabel", { number: s.grupa })}
                </div>
              )}
            </div>
            <div className="shrink-0">
              <StatusBadge
                variant={s.isActive ? "active" : "inactive"}
                label={s.isActive ? t("students.table.active") : t("students.table.inactive")}
              />
            </div>
          </div>
          <div className="grid w-full grid-cols-2 gap-2">
            <button
              onClick={() => onEditRequest(s)}
              className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap border border-primary-300/20 px-2.5 py-1 text-[11px] font-semibold text-primary-300 transition-colors hover:bg-primary-300/10"
            >
              <Edit size={13} />
              {t("students.table.editData")}
            </button>
            <button
              onClick={() => onResetRequest(s)}
              disabled={resetting === s.id}
              className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap border border-good/30 px-2.5 py-1 text-[11px] font-semibold text-good transition-colors hover:bg-good/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {resetting === s.id ? <Spinner color="border-current" /> : <Refresh size={13} />}
              {t("students.table.resetPassword")}
            </button>
          </div>
        </div>
      )}
      footer={footer}
    />
  );
});
