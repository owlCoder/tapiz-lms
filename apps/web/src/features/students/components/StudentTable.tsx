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

const TH_BASE: React.CSSProperties = {
  textAlign: "left",
  padding: "10px 16px",
  fontFamily: "var(--font-mono)",
  fontSize: 9,
  fontWeight: 600,
  letterSpacing: "0.18em",
  textTransform: "uppercase",
  background: "var(--color-ink-300)",
  borderBottom: "1px solid var(--color-border)",
  cursor: "pointer",
  userSelect: "none",
  whiteSpace: "nowrap",
};

const TD: React.CSSProperties = { padding: "10px 16px", borderBottom: "1px solid var(--color-border)" };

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

  const thSort = (field: string, label: string, extraStyle: React.CSSProperties = {}) => {
    const active = sortField === field;
    const arrow = active && sortDir === "desc" ? "?" : "?";
    return (
      <th
        style={{ ...TH_BASE, color: active ? "var(--color-primary-300)" : "var(--color-txt-4)", ...extraStyle }}
        onClick={() => onSort?.(field)}
      >
        {label}
        <span style={{ marginLeft: 4, fontSize: 8, opacity: 0.7 }}>{active ? arrow : ""}</span>
      </th>
    );
  };

  const renderActions = (student: Student, isMobile = false) => {
    const editBtn = (
      <button
        onClick={() => onEditRequest(student)}
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 5,
          padding: "5px 10px",
          fontSize: 11,
          fontWeight: 600,
          color: "var(--color-primary-300)",
          background: "transparent",
          border: "1px solid rgba(94,231,255,0.2)",
          cursor: "pointer",
          whiteSpace: "nowrap",
          flex: isMobile ? 1 : undefined,
          transition: "background 0.12s ease",
        }}
        onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "rgba(94,231,255,0.08)"}
        onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}
      >
        <Edit size={13} />
        {t("students.table.editData")}
      </button>
    );

    const resetBtn = (
      <button
        onClick={() => onResetRequest(student)}
        disabled={resetting === student.id}
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 5,
          padding: "5px 10px",
          fontSize: 11,
          fontWeight: 600,
          color: "var(--color-good)",
          background: "transparent",
          border: "1px solid rgba(77,214,163,0.2)",
          cursor: resetting === student.id ? "not-allowed" : "pointer",
          opacity: resetting === student.id ? 0.5 : 1,
          whiteSpace: "nowrap",
          flex: isMobile ? 1 : undefined,
          transition: "background 0.12s ease",
        }}
        onMouseEnter={e => { if (resetting !== student.id) (e.currentTarget as HTMLElement).style.background = "rgba(77,214,163,0.08)"; }}
        onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}
      >
        {resetting === student.id
          ? <Spinner color="border-current" />
          : <Refresh size={13} />}
        {t("students.table.resetPassword")}
      </button>
    );

    if (isMobile) {
      return <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, width: "100%" }}>{editBtn}{resetBtn}</div>;
    }
    return <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "flex-end", gap: 6 }}>{editBtn}{resetBtn}</div>;
  };

  return (
    <div style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)" }}>

      {/* Mobile card view */}
      <div className="block md:hidden">
        {students.map((s, idx) => (
          <div
            key={s.id}
            style={{
              padding: 14,
              borderBottom: "1px solid var(--color-border)",
              background: idx % 2 === 0 ? "var(--color-ink-200)" : "var(--color-ink-100)",
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, marginBottom: 4 }}>
                  <span style={{
                    padding: "1px 6px",
                    background: "rgba(94,231,255,0.06)",
                    border: "1px solid rgba(94,231,255,0.2)",
                    color: "var(--color-primary-300)",
                    fontSize: 10,
                    fontWeight: 700,
                  }}>
                    {s.smer} {s.indexNumber}/{s.enrollmentYear}
                  </span>
                </div>
                <div style={{ fontWeight: 600, color: "var(--color-txt-1)", marginBottom: 2 }}>{s.lastName} {s.firstName}</div>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-3)", wordBreak: "break-all" }}>{s.email}</div>
                {s.grupa != null && (
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-primary-300)", marginTop: 2 }}>
                    {t("students.table.groupLabel", { number: s.grupa })}
                  </div>
                )}
              </div>
              <div style={{ flexShrink: 0 }}>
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
        <table className="w-full text-sm" style={{ minWidth: 720 }}>
          <thead>
            <tr>
              {thSort("indexNumber", t("students.table.index"))}
              {thSort("lastName", t("students.table.name"))}
              <th style={{ ...TH_BASE, cursor: "default" }}>Email</th>
              {thSort("grupa", t("students.table.group"))}
              <th style={{ ...TH_BASE, textAlign: "right", cursor: "default" }}>{t("students.table.actions")}</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s, idx) => (
              <tr
                key={s.id}
                style={{ background: idx % 2 === 0 ? "var(--color-ink-200)" : "var(--color-ink-100)" }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "var(--color-ink-300)"}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = idx % 2 === 0 ? "var(--color-ink-200)" : "var(--color-ink-100)"}
              >
                <td style={TD}>
                  <span style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: 10,
                    fontWeight: 700,
                    padding: "1px 6px",
                    background: "rgba(94,231,255,0.06)",
                    border: "1px solid rgba(94,231,255,0.2)",
                    color: "var(--color-primary-300)",
                    whiteSpace: "nowrap",
                  }}>
                    {s.smer} {s.indexNumber}/{s.enrollmentYear}
                  </span>
                </td>
                <td style={TD}>
                  <span style={{ fontWeight: 600, color: "var(--color-txt-1)" }}>{s.lastName} {s.firstName}</span>
                  <p className="lg:hidden" style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-3)", marginTop: 2, wordBreak: "break-all" }}>{s.email}</p>
                </td>
                <td className="hidden lg:table-cell" style={{ ...TD, fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-3)", wordBreak: "break-all" }}>{s.email}</td>
                <td className="hidden xl:table-cell" style={TD}>
                  {s.grupa != null
                    ? <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 700, color: "var(--color-primary-300)", padding: "1px 5px", border: "1px solid rgba(94,231,255,0.2)" }}>G{s.grupa}</span>
                    : <span style={{ color: "var(--color-txt-4)" }}>—</span>}
                </td>
                <td style={{ ...TD, textAlign: "right" }}>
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
        <div style={{ padding: "10px 16px", borderTop: "1px solid var(--color-border)" }}>
          <Pagination page={page} totalPages={totalPages} onChange={onPageChange} totalItems={totalItems} pageSize={pageSize} />
        </div>
      )}
    </div>
  );
});
