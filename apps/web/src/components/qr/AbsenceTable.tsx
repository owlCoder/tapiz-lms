// Responsive table/card list of absence students with sortable columns.
import { useState } from "react";
import { Pagination } from "../shared/Pagination";
import type { AbsenceStudent } from "../../models/attendance/Absence";
import { ALL_SESSION_TYPES, TYPE_COLORS } from "../../constants/SessionTypes";
import type { SessionType } from "../../constants/SessionTypes";
import { CheckCircle } from "../icons";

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

// ── helpers ──────────────────────────────────────────────────────────────────

function formatIndex(s: AbsenceStudent) {
  return `${s.smer} ${s.indexNumber}/${s.enrollmentYear}`;
}

function AttendanceBar({ attended, total }: { attended: number; total: number }) {
  if (total === 0) return <span className="text-xs text-gray-300">—</span>;
  const pct = Math.round((attended / total) * 100);
  const color = pct === 0 ? "bg-red-400" : pct < 25 ? "bg-amber-400" : "bg-emerald-400";
  return (
    <div className="flex items-center gap-2 min-w-22.5">
      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-[10px] text-gray-500 font-mono whitespace-nowrap">
        {attended}/{total}
      </span>
    </div>
  );
}

function TypeBreakdown({ byType }: { byType: AbsenceStudent["byType"] }) {
  const active = ALL_SESSION_TYPES.filter((t) => byType[t]?.total > 0);
  if (active.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1">
      {active.map((t) => {
        const { attended, total } = byType[t];
        const colorCls = TYPE_COLORS[t as SessionType] ?? "bg-gray-100 text-gray-600";
        return (
          <span
            key={t}
            title={`${t}: ${attended}/${total}`}
            className={`inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-md ${colorCls}`}
          >
            {t.split(" ")[0]}
            <span className="font-mono opacity-70">{attended}/{total}</span>
          </span>
        );
      })}
    </div>
  );
}

// ── sortable header ───────────────────────────────────────────────────────────

function SortTh({
  col, sortKey, sortDir, onToggle, children, className = "",
}: {
  col: SortKey;
  sortKey: SortKey;
  sortDir: SortDir;
  onToggle: (k: SortKey) => void;
  children: React.ReactNode;
  className?: string;
}) {
  const active = sortKey === col;
  return (
    <th
      onClick={() => onToggle(col)}
      className={`text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider cursor-pointer select-none hover:text-gray-600 transition-colors ${className}`}
    >
      <span className="inline-flex items-center gap-1">
        {children}
        <span className="text-[10px] opacity-60">{active ? (sortDir === "asc" ? "↑" : "↓") : ""}</span>
      </span>
    </th>
  );
}

// ── sort logic ────────────────────────────────────────────────────────────────

function sortStudents(students: AbsenceStudent[], key: SortKey, dir: SortDir) {
  return [...students].sort((a, b) => {
    let cmp = 0;
    if (key === "name") cmp = a.lastName.localeCompare(b.lastName, "sr") || a.firstName.localeCompare(b.firstName, "sr");
    if (key === "index") cmp = a.smer.localeCompare(b.smer) || a.enrollmentYear - b.enrollmentYear || a.indexNumber - b.indexNumber;
    if (key === "attendance") cmp = a.attendedSessions - b.attendedSessions;
    return dir === "asc" ? cmp : -cmp;
  });
}

// ── main export ───────────────────────────────────────────────────────────────

export function AbsenceTable({ students, totalItems, totalSessions, page, totalPages, pageSize, onPageChange }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>("attendance");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("asc"); }
  };

  const sorted = sortStudents(students, sortKey, sortDir);

  if (sorted.length === 0) {
    return (
      <div className="card text-center py-12 text-gray-400">
        <div className="flex flex-col items-center justify-center h-full">
          <CheckCircle size={32} className="text-emerald-500 mb-1" />
          <p className="text-sm">Nema studenata koji odgovaraju ovom filteru.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card p-0 overflow-hidden">

      {/* Desktop table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <SortTh col="name" sortKey={sortKey} sortDir={sortDir} onToggle={toggleSort}>Student</SortTh>
              <SortTh col="index" sortKey={sortKey} sortDir={sortDir} onToggle={toggleSort}>Indeks</SortTh>
              <SortTh col="attendance" sortKey={sortKey} sortDir={sortDir} onToggle={toggleSort}>Ukupno prisustvo</SortTh>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Po tipu</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {sorted.map((s, idx) => (
              <tr key={s.id} className={idx % 2 === 0 ? "bg-white" : "bg-gray-50/50"}>
                <td className="px-4 py-3">
                  <p className="font-medium text-gray-900">{s.lastName} {s.firstName}</p>
                </td>
                <td className="px-4 py-3">
                  <span className="text-xs text-gray-700 font-mono">{formatIndex(s)}</span>
                </td>
                <td className="px-4 py-3">
                  <AttendanceBar attended={s.attendedSessions} total={totalSessions} />
                </td>
                <td className="px-4 py-3">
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
          <div key={s.id} className="p-4 space-y-2 border-b border-gray-100">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-medium text-gray-900 text-sm">{s.lastName} {s.firstName}</p>
                <p className="text-xs text-gray-400 font-mono">{formatIndex(s)}</p>
              </div>
              <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${s.attendedSessions === 0 ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"
                }`}>
                {s.attendedSessions}/{totalSessions}
              </span>
            </div>
            <AttendanceBar attended={s.attendedSessions} total={totalSessions} />
            <TypeBreakdown byType={s.byType} />
          </div>
        ))}
      </div>

      <div className="px-4 pb-2">
        <Pagination
          page={page}
          totalPages={totalPages}
          onChange={onPageChange}
          totalItems={totalItems}
          pageSize={pageSize}
        />
      </div>

    </div>
  );
}
