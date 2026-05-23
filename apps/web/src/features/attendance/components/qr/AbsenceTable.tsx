// Responsive table/card list of absence students with sortable columns.
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pagination } from "../../../../shared/components/shared/Pagination";
import { NoStudentsState } from "../../../../shared/components/shared/NoStudentsState";
import type { AbsenceStudent } from "../../../../shared/models/Absence";
import { ALL_SESSION_TYPES, TYPE_COLORS } from "../../../../constants/SessionTypes";
import type { SessionType } from "../../../../constants/SessionTypes";

type SortKey = "name" | "index" | "attendance";
type SortDir = "asc" | "desc";

interface Props {
  students: AbsenceStudent[];
  totalItems: number;
  totalSessions: number;
  page: number;
  totalPages: number;
  pageSize: number;
  onPageChange: (p: number) => void;
}

function formatIndex(s: AbsenceStudent) {
  return `${s.smer} ${s.indexNumber}/${s.enrollmentYear}`;
}

function AttendanceBar({ attended, total }: { attended: number; total: number }) {
  if (total === 0) return <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-4)" }}>—</span>;
  const pct = Math.round((attended / total) * 100);
  const barColor = pct === 0 ? "var(--color-warn)" : pct < 25 ? "rgba(255,180,80,0.9)" : "var(--color-good)";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 90 }}>
      <div style={{ flex: 1, height: 2, background: "var(--color-ink-400)", position: "relative" }}>
        <div style={{ position: "absolute", inset: 0, width: `${pct}%`, background: barColor }} />
      </div>
      <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-3)", whiteSpace: "nowrap" }}>
        {attended}/{total}
      </span>
    </div>
  );
}

function TypeBreakdown({ byType }: { byType: AbsenceStudent["byType"] }) {
  const active = ALL_SESSION_TYPES.filter((t) => byType[t]?.total > 0);
  if (active.length === 0) return null;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
      {active.map((t) => {
        const { attended, total } = byType[t];
        const colorCls = TYPE_COLORS[t as SessionType] ?? "border border-[var(--color-border-hi)] text-[var(--color-txt-3)]";
        return (
          <span
            key={t}
            title={`${t}: ${attended}/${total}`}
            className={`inline-flex items-center gap-1 font-mono text-[9px] tracking-widest uppercase font-medium px-1.5 py-0.5 ${colorCls}`}
          >
            {t.split(" ")[0]}
            <span style={{ opacity: 0.7 }}>{attended}/{total}</span>
          </span>
        );
      })}
    </div>
  );
}

function SortTh({
  col, sortKey, sortDir, onToggle, children, className = "",
}: {
  col: SortKey; sortKey: SortKey; sortDir: SortDir;
  onToggle: (k: SortKey) => void; children: React.ReactNode; className?: string;
}) {
  const active = sortKey === col;
  return (
    <th
      onClick={() => onToggle(col)}
      className={className}
      style={{
        textAlign: "left",
        padding: "10px 16px",
        fontFamily: "var(--font-mono)",
        fontSize: 9,
        fontWeight: 600,
        letterSpacing: "0.18em",
        textTransform: "uppercase",
        cursor: "pointer",
        userSelect: "none",
        color: active ? "var(--color-primary-300)" : "var(--color-txt-4)",
        background: "var(--color-ink-300)",
        borderBottom: "1px solid var(--color-border)",
        whiteSpace: "nowrap",
      }}
    >
      <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
        {children}
        {active && (
          <svg width="8" height="8" viewBox="0 0 8 8" style={{ opacity: 0.7, flexShrink: 0 }}>
            {sortDir === "asc"
              ? <polyline points="1,6 4,2 7,6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              : <polyline points="1,2 4,6 7,2" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />}
          </svg>
        )}
      </span>
    </th>
  );
}

function sortStudents(students: AbsenceStudent[], key: SortKey, dir: SortDir) {
  return [...students].sort((a, b) => {
    let cmp = 0;
    if (key === "name") cmp = a.lastName.localeCompare(b.lastName, "sr") || a.firstName.localeCompare(b.firstName, "sr");
    if (key === "index") cmp = a.smer.localeCompare(b.smer) || a.enrollmentYear - b.enrollmentYear || a.indexNumber - b.indexNumber;
    if (key === "attendance") cmp = a.attendedSessions - b.attendedSessions;
    return dir === "asc" ? cmp : -cmp;
  });
}

const TD: React.CSSProperties = { padding: "10px 16px", borderBottom: "1px solid var(--color-border)" };

export function AbsenceTable({ students, totalItems, totalSessions, page, totalPages, pageSize, onPageChange }: Props) {
  const { t } = useTranslation("attendance");
  const [sortKey, setSortKey] = useState<SortKey>("attendance");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("asc"); }
  };

  const sorted = sortStudents(students, sortKey, sortDir);

  if (sorted.length === 0) {
    return (
      <div style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)" }}>
        <NoStudentsState message={t("absences.noResults")} />
      </div>
    );
  }

  return (
    <div style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)" }}>

      {/* Desktop table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <SortTh col="name" sortKey={sortKey} sortDir={sortDir} onToggle={toggleSort}>{t("absences.colStudent")}</SortTh>
              <SortTh col="index" sortKey={sortKey} sortDir={sortDir} onToggle={toggleSort}>{t("absences.colIndex")}</SortTh>
              <SortTh col="attendance" sortKey={sortKey} sortDir={sortDir} onToggle={toggleSort}>{t("absences.colAttendance")}</SortTh>
              <th style={{
                textAlign: "left", padding: "10px 16px",
                fontFamily: "var(--font-mono)", fontSize: 9, fontWeight: 600,
                letterSpacing: "0.18em", textTransform: "uppercase",
                color: "var(--color-txt-4)", background: "var(--color-ink-300)",
                borderBottom: "1px solid var(--color-border)",
              }}>{t("absences.colByType")}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((s, idx) => (
              <tr
                key={s.id}
                style={{ background: idx % 2 === 0 ? "var(--color-ink-200)" : "var(--color-ink-100)" }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "var(--color-ink-300)"}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = idx % 2 === 0 ? "var(--color-ink-200)" : "var(--color-ink-100)"}
              >
                <td style={TD}>
                  <p style={{ fontWeight: 600, color: "var(--color-txt-1)" }}>{s.lastName} {s.firstName}</p>
                </td>
                <td style={TD}>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--color-txt-2)" }}>{formatIndex(s)}</span>
                </td>
                <td style={TD}>
                  <AttendanceBar attended={s.attendedSessions} total={totalSessions} />
                </td>
                <td style={TD}>
                  <TypeBreakdown byType={s.byType} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="md:hidden">
        {sorted.map((s) => (
          <div key={s.id} style={{ padding: 16, borderBottom: "1px solid var(--color-border)", display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
              <div>
                <p style={{ fontWeight: 600, fontSize: 13, color: "var(--color-txt-1)" }}>{s.lastName} {s.firstName}</p>
                <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-4)", marginTop: 2 }}>{formatIndex(s)}</p>
              </div>
              <span style={{
                fontFamily: "var(--font-mono)",
                fontSize: 10,
                fontWeight: 700,
                padding: "2px 8px",
                border: `1px solid ${s.attendedSessions === 0 ? "rgba(255,122,77,0.4)" : "rgba(255,180,80,0.4)"}`,
                color: s.attendedSessions === 0 ? "var(--color-warn)" : "rgba(255,180,80,0.9)",
                background: s.attendedSessions === 0 ? "rgba(255,122,77,0.08)" : "rgba(255,180,80,0.06)",
              }}>
                {s.attendedSessions}/{totalSessions}
              </span>
            </div>
            <AttendanceBar attended={s.attendedSessions} total={totalSessions} />
            <TypeBreakdown byType={s.byType} />
          </div>
        ))}
      </div>

      <div style={{ padding: "8px 16px" }}>
        <Pagination page={page} totalPages={totalPages} onChange={onPageChange} totalItems={totalItems} pageSize={pageSize} />
      </div>
    </div>
  );
}
