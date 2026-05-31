// Table of registered students with edit and password-reset actions.
import { memo } from "react";
import { useTranslation } from "react-i18next";
import { Edit, Refresh } from "../../../shared/components/icons";
import { Pagination } from "../../../shared/components/shared/Pagination";
import { NoStudentsState } from "../../../shared/components/shared/NoStudentsState";
import { Student } from "../../../shared/models/Student";
import { StatusBadge } from "../../../shared/components/ui/feedback/StatusBadge";
import { Spinner } from "../../../shared/components/ui/feedback/Spinner";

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

const TH_BASE =
  "border-b border-border bg-ink-300 px-4 py-2.5 text-left font-mono text-[9px] font-semibold uppercase tracking-[0.18em] select-none whitespace-nowrap";
const TD_BASE = "border-b border-border px-4 py-2.5";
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

  const thSort = (field: string, label: string) => {
    const active = sortField === field;
    const arrow = active ? (sortDir === "desc" ? "↓" : "↑") : "";
    return (
      <th
        className={`${TH_BASE} cursor-pointer ${active ? "text-primary-300" : "text-txt-4"}`}
        onClick={() => onSort?.(field)}
      >
        {label}
        <span className="ml-1 text-[8px] opacity-70">{arrow}</span>
      </th>
    );
  };

  const renderActions = (student: Student, isMobile = false) => {
    const editBtn = (
      <button
        onClick={() => onEditRequest(student)}
        className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap border border-primary-300/20 px-2.5 py-1 text-[11px] font-semibold text-primary-300 transition-colors hover:bg-primary-300/10 ${
          isMobile ? "flex-1" : ""
        }`}
      >
        <Edit size={13} />
        {t("students.table.editData")}
      </button>
    );

    const resetBtn = (
      <button
        onClick={() => onResetRequest(student)}
        disabled={resetting === student.id}
        className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap border border-good/30 px-2.5 py-1 text-[11px] font-semibold text-good transition-colors hover:bg-good/10 disabled:cursor-not-allowed disabled:opacity-50 ${
          isMobile ? "flex-1" : ""
        }`}
      >
        {resetting === student.id
          ? <Spinner color="border-current" />
          : <Refresh size={13} />}
        {t("students.table.resetPassword")}
      </button>
    );

    if (isMobile) {
      return <div className="grid w-full grid-cols-2 gap-2">{editBtn}{resetBtn}</div>;
    }
    return <div className="flex flex-wrap items-center justify-end gap-1.5">{editBtn}{resetBtn}</div>;
  };

  return (
    <div className="border border-border bg-ink-200">

      {/* Mobile card view */}
      <div className="block md:hidden">
        {students.map((s, idx) => (
          <div
            key={s.id}
            className={`flex flex-col gap-2 border-b border-border p-3.5 ${idx % 2 === 0 ? "bg-ink-200" : "bg-ink-100"}`}
          >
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
                <StatusBadge variant={s.isActive ? "active" : "inactive"} label={s.isActive ? t("students.table.active") : t("students.table.inactive")} />
              </div>
            </div>
            <div>{renderActions(s, true)}</div>
          </div>
        ))}
        {students.length === 0 && <NoStudentsState message={t("students.table.empty")} />}
      </div>

      {/* Desktop table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="min-w-[720px] w-full text-sm">
          <thead>
            <tr>
              {thSort("indexNumber", t("students.table.index"))}
              {thSort("lastName", t("students.table.name"))}
              <th className={`${TH_BASE} cursor-default text-txt-4`}>Email</th>
              {thSort("grupa", t("students.table.group"))}
              <th className={`${TH_BASE} cursor-default text-right text-txt-4`}>{t("students.table.actions")}</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s, idx) => (
              <tr
                key={s.id}
                className={`${idx % 2 === 0 ? "bg-ink-200" : "bg-ink-100"} hover:bg-ink-300`}
              >
                <td className={TD_BASE}>
                  <span className={INDEX_PILL}>
                    {s.smer} {s.indexNumber}/{s.enrollmentYear}
                  </span>
                </td>
                <td className={TD_BASE}>
                  <span className="font-semibold text-txt-1">{s.lastName} {s.firstName}</span>
                  <p className="mt-0.5 break-all font-mono text-[10px] text-txt-3 lg:hidden">{s.email}</p>
                </td>
                <td className={`${TD_BASE} hidden break-all font-mono text-[10px] text-txt-3 lg:table-cell`}>{s.email}</td>
                <td className={`${TD_BASE} hidden xl:table-cell`}>
                  {s.grupa != null
                    ? <span className="border border-primary-300/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-primary-300">G{s.grupa}</span>
                    : <span className="text-txt-4">—</span>}
                </td>
                <td className={`${TD_BASE} text-right`}>
                  {renderActions(s)}
                </td>
              </tr>
            ))}
            {students.length === 0 && (
              <tr>
                <td colSpan={5}><NoStudentsState message={t("students.table.empty")} /></td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showPagination && totalPages > 1 && (
        <div className="border-t border-border px-4 py-2.5">
          <Pagination page={page} totalPages={totalPages} onChange={onPageChange} totalItems={totalItems} pageSize={pageSize} />
        </div>
      )}
    </div>
  );
});
