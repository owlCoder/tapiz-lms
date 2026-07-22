// Table of registered students with edit and password-reset actions.
import { memo, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Badge, Button, Edit, RefreshCw } from "@tapizlabs/ui";
import { Pagination } from "../../../shared/components/shared/Pagination";
import { NoStudentsState } from "../../../shared/components/shared/NoStudentsState";
import { Student } from "../../../shared/models/Student";
import { StatusBadge } from "../../../shared/components/ui/feedback/StatusBadge";
import { DataTable } from "@tapizlabs/ui";
import type { Column } from "@tapizlabs/ui";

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
          <Badge variant="info" className="whitespace-nowrap">
            {s.smer} {s.indexNumber}/{s.enrollmentYear}
          </Badge>
        ),
      },
      {
        id: "lastName",
        header: t("students.table.name"),
        sortable: true,
        cell: (s) => (
          <>
            <span className="font-semibold text-txt-1">{s.lastName} {s.firstName}</span>
            <p className="mt-0.5 break-all text-xs text-txt-3 lg:hidden">{s.email}</p>
          </>
        ),
      },
      {
        id: "email",
        header: "Email",
        className: "hidden lg:table-cell break-all text-xs text-txt-3",
        cell: (s) => s.email,
      },
      {
        id: "grupa",
        header: t("students.table.group"),
        sortable: true,
        className: "hidden xl:table-cell",
        cell: (s) =>
          s.grupa != null ? (
            <Badge variant="info">
              G{s.grupa}
            </Badge>
          ) : (
            <span className="text-txt-4">-</span>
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
          <Button
            variant="secondary"
            size="xs"
            icon={<Edit size={13} />}
            onClick={() => onEditRequest(s)}
          >
            {t("students.table.editData")}
          </Button>
          <Button
            variant="secondary"
            size="xs"
            icon={<RefreshCw size={13} />}
            onClick={() => onResetRequest(s)}
            disabled={resetting === s.id}
            loading={resetting === s.id}
          >
            {t("students.table.resetPassword")}
          </Button>
        </div>
      )}
      mobileCard={(s) => (
        <div className="flex flex-col gap-2 border-b border-border p-3.5">
          <div className="flex items-start justify-between">
            <div>
              <div className="mb-1 text-xs">
                <Badge variant="info">
                  {s.smer} {s.indexNumber}/{s.enrollmentYear}
                </Badge>
              </div>
              <div className="mb-0.5 font-semibold text-txt-1">{s.lastName} {s.firstName}</div>
              <div className="break-all text-xs text-txt-3">{s.email}</div>
              {s.grupa != null && (
                <div className="mt-0.5 text-xs text-primary-300">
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
            <Button
              variant="secondary"
              size="xs"
              icon={<Edit size={13} />}
              onClick={() => onEditRequest(s)}
            >
              {t("students.table.editData")}
            </Button>
            <Button
              variant="secondary"
              size="xs"
              icon={<RefreshCw size={13} />}
              onClick={() => onResetRequest(s)}
              disabled={resetting === s.id}
              loading={resetting === s.id}
            >
              {t("students.table.resetPassword")}
            </Button>
          </div>
        </div>
      )}
      footer={footer}
    />
  );
});
