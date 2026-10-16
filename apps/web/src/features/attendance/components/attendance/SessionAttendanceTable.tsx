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
          <p className="text-xs text-txt-3 mt-1">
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
        <>
          <TypeBadge type={a.session.sessionType as SessionType} number={a.session.sessionNumber} />
          <p className="mt-1">
            <span className="inline-flex items-center rounded-md bg-(--tapiz-bg-surface-muted) px-1.5 py-0.5 text-2xs font-medium text-txt-2">
              {new Date(a.recordedAt).toLocaleDateString(dateLocale(), {
                day: "2-digit", month: "2-digit", year: "numeric",
              })}{" "}
              {new Date(a.recordedAt).toLocaleTimeString(dateLocale(), {
                hour: "2-digit", minute: "2-digit",
              })}
            </span>
          </p>
        </>
      ),
    },
    {
      id: "assistant",
      header: t("attendanceTable.colAssistant"),
      sortable: true,
      sortAccessor: (a) => a.session.assistant ? `${a.session.assistant.lastName} ${a.session.assistant.firstName}` : "",
      cell: (a) => a.session.assistant ? (
        <span className="text-txt-2 text-sm">
          {a.session.assistant.firstName} {a.session.assistant.lastName}
        </span>
      ) : (
        <span className="text-txt-4 text-xs">-</span>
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
                    <User size={14} className="text-txt-3" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-txt-1">
                      {a.student.lastName} {a.student.firstName}
                    </p>
                    <p className="text-xs text-txt-3 mt-0.5">
                      {a.student.smer} {a.student.indexNumber}/{a.student.enrollmentYear}
                    </p>
                  </div>
                </div>
                <TypeBadge type={a.session.sessionType as SessionType} number={a.session.sessionNumber} />
              </div>

              <div className="flex items-center justify-end text-xs">
                <span className="inline-flex items-center rounded-md bg-(--tapiz-bg-surface-muted) px-1.5 py-0.5 text-2xs font-medium text-txt-2">
                  {new Date(a.recordedAt).toLocaleDateString(dateLocale(), {
                    day: "2-digit", month: "2-digit",
                  })}{" "}
                  {new Date(a.recordedAt).toLocaleTimeString(dateLocale(), {
                    hour: "2-digit", minute: "2-digit",
                  })}
                </span>
              </div>

              {a.session.assistant && (
                <p className="text-xs text-txt-3">
                  {t("attendanceTable.colAssistant")}: <span className="text-txt-2 font-medium">{a.session.assistant.firstName} {a.session.assistant.lastName}</span>
                </p>
              )}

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

