// Table listing all attendances for a given subject with sorting and delete actions.
import { memo, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Trash, User } from "@tapizlabs/ui";
import { NoStudentsState } from "../../../../shared/components/shared/NoStudentsState";
import type { Attendance } from "../../../../shared/models/Attendance";
import { SessionType } from "../../../../constants/SessionTypes";
import { TypeBadge } from "../sessions/TypeBadge";
import { Pagination } from "../../../../shared/components/shared/Pagination";
import { DataTable, type Column } from "@tapizlabs/ui";
import { dateLocale } from "../../../../utils/date";

interface AttendanceTableProps {
  attendances: Attendance[];
  onDeleteClick: (att: Attendance) => void;
  deleting?: boolean;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems: number;
  pageSize: number;
}

export const AttendanceTable = memo(function AttendanceTable({
  attendances,
  onDeleteClick,
  deleting = false,
  page,
  totalPages,
  onPageChange,
  totalItems,
  pageSize,
}: AttendanceTableProps) {
  const { t } = useTranslation("attendance");

  // Pre-sort by date descending to match original default presentation order.
  const defaultSorted = useMemo(
    () => [...attendances].sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime()),
    [attendances],
  );

  if (defaultSorted.length === 0) {
    return <NoStudentsState message={t("attendanceTable.empty")} className="py-12" />;
  }

  const columns: Column<Attendance>[] = [
    {
      id: "student",
      header: t("attendanceTable.colStudent"),
      sortable: true,
      sortAccessor: (a) => `${a.student.lastName} ${a.student.firstName}`,
      cell: (a) => (
        <>
          <span className="font-medium text-txt-1">
            {a.student.lastName} {a.student.firstName}
          </span>
          <p className="text-xs text-txt-3 mt-0.5 font-mono">
            <span className="mr-1 rounded border border-border-hi bg-ink-300 px-1 py-0.5 text-xs font-semibold text-primary-300">
              {a.student.smer} {a.student.indexNumber}/{a.student.enrollmentYear}
            </span>
          </p>
        </>
      ),
    },
    {
      id: "session",
      header: t("attendanceTable.colSession"),
      sortable: true,
      sortAccessor: (a) => a.session.sessionNumber,
      cell: (a) => (
        <span className="inline-flex items-center gap-1 rounded border border-border-hi bg-ink-300 px-2 py-0.5 text-xs font-medium text-primary-300">
          #{a.session.sessionNumber}
        </span>
      ),
    },
    {
      id: "type",
      header: t("attendanceTable.colType"),
      sortable: true,
      sortAccessor: (a) => a.session.sessionType ?? "",
      cell: (a) => <TypeBadge type={a.session.sessionType as SessionType} />,
    },
    {
      id: "date",
      header: t("attendanceTable.colRecorded"),
      sortable: true,
      sortAccessor: (a) => new Date(a.recordedAt),
      cell: (a) => (
        <span className="text-txt-3 text-xs">
          {new Date(a.recordedAt).toLocaleDateString(dateLocale(), {
            day: "2-digit", month: "2-digit", year: "numeric",
          })}{" "}
          {new Date(a.recordedAt).toLocaleTimeString(dateLocale(), {
            hour: "2-digit", minute: "2-digit",
          })}
        </span>
      ),
    },
  ];

  const deleteButton = (a: Attendance) => (
    <button
      onClick={() => onDeleteClick(a)}
      disabled={deleting}
      className="inline-flex items-center gap-1 rounded-sm text-xs font-medium text-warn border border-warn px-2.5 py-1.5 hover:bg-warn/10 transition-colors disabled:opacity-50"
    >
      {deleting
        ? <><span className="w-3 h-3 border border-warn border-t-transparent animate-spin" /> {t("attendanceTable.deleting")}</>
        : <><Trash size={14} className="mt-0.5" /> {t("attendanceTable.markAbsent")}</>}
    </button>
  );

  return (
    <div className="space-y-4">
      <div className="card overflow-hidden p-0">
        <DataTable<Attendance>
          data={defaultSorted}
          columns={columns}
          rowKey={(a) => String(a.id)}
          rowActions={deleteButton}
          mobileCard={(a) => (
            <div className="card p-4 space-y-3" style={{ animation: "var(--animate-fade-in-up)" }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full border border-border-hi bg-ink-300">
                    <User size={14} className="text-primary-300" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-txt-1">
                      {a.student.lastName} {a.student.firstName}
                    </p>
                    <p className="text-xs text-txt-3 font-mono">
                      {a.student.smer} {a.student.indexNumber}/{a.student.enrollmentYear}
                    </p>
                  </div>
                </div>
                <TypeBadge type={a.session.sessionType as SessionType} />
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 rounded border border-border-hi bg-ink-300 px-2 py-0.5 font-medium text-primary-300">
                  {t("attendanceTable.colSession")}&nbsp;#{a.session.sessionNumber}
                </span>
                <span className="text-txt-3">
                  {new Date(a.recordedAt).toLocaleDateString(dateLocale(), {
                    day: "2-digit", month: "2-digit",
                  })}{" "}
                  {new Date(a.recordedAt).toLocaleTimeString(dateLocale(), {
                    hour: "2-digit", minute: "2-digit",
                  })}
                </span>
              </div>

              {deleteButton(a)}
            </div>
          )}
          footer={
            <div className="px-4 pb-2">
              <Pagination
                page={page}
                totalPages={totalPages}
                onChange={onPageChange}
                totalItems={totalItems}
                pageSize={pageSize}
              />
            </div>
          }
        />
      </div>
    </div>
  );
});

