// Table listing all attendances for a given subject with sorting and delete actions.
import { memo, useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Trash, User } from "../../../../shared/components/icons";
import { NoStudentsState } from "../../../../shared/components/shared/NoStudentsState";
import type { Attendance } from "../../../../shared/models/Attendance";
import { SessionType } from "../../../../constants/SessionTypes";
import { TypeBadge } from "../sessions/TypeBadge";
import { Pagination } from "../../../../shared/components/shared/Pagination";

type SortKey = "student" | "session" | "type" | "date";
type SortDir = "asc" | "desc";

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

function SortTh({
  col, label, sortKey, sortDir, onToggle,
  className = "",
}: {
  col: SortKey; label: string; sortKey: SortKey; sortDir: SortDir;
  onToggle: (k: SortKey) => void; className?: string;
}) {
  const active = sortKey === col;
  return (
    <th
      onClick={() => onToggle(col)}
      className={`text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider cursor-pointer select-none hover:text-gray-600 transition-colors ${className}`}
    >
      {label}{" "}
      <span className="inline-block w-3">
        {active ? (sortDir === "asc" ? "?" : "?") : ""}
      </span>
    </th>
  );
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
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(d => d === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDir(key === "date" ? "desc" : "asc");
    }
  };

  const sorted = useMemo(() => {
    return [...attendances].sort((a, b) => {
      let v = 0;
      switch (sortKey) {
        case "student":
          v = `${a.student.lastName} ${a.student.firstName}`.localeCompare(
            `${b.student.lastName} ${b.student.firstName}`, "sr", { sensitivity: "base" }
          );
          break;
        case "session":
          v = a.session.sessionNumber - b.session.sessionNumber;
          break;
        case "type":
          v = (a.session.sessionType ?? "").localeCompare(b.session.sessionType ?? "", "sr", { sensitivity: "base" });
          break;
        case "date":
          v = new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime();
          break;
      }
      return sortDir === "asc" ? v : -v;
    });
  }, [attendances, sortKey, sortDir]);

  if (sorted.length === 0) {
    return <NoStudentsState message={t("attendanceTable.empty")} className="py-12" />;
  }

  return (
    <div className="space-y-4">
      {/* Desktop table */}
      <div className="card overflow-hidden p-0 hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <SortTh col="student" label={t("attendanceTable.colStudent")} sortKey={sortKey} sortDir={sortDir} onToggle={toggleSort} />
                <SortTh col="session" label={t("attendanceTable.colSession")} sortKey={sortKey} sortDir={sortDir} onToggle={toggleSort} />
                <SortTh col="type" label={t("attendanceTable.colType")} sortKey={sortKey} sortDir={sortDir} onToggle={toggleSort} className="hidden lg:table-cell" />
                <SortTh col="date" label={t("attendanceTable.colRecorded")} sortKey={sortKey} sortDir={sortDir} onToggle={toggleSort} className="hidden md:table-cell" />
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  {t("attendanceTable.colActions")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-primary-50">
              {sorted.map((a) => (
                <tr key={a.id} className="hover:bg-gray-50/70 transition-colors group">
                  <td className="px-4 py-3">
                    <span className="font-medium text-gray-900">
                      {a.student.lastName} {a.student.firstName}
                    </span>
                    <p className="text-xs text-gray-400 mt-0.5 font-mono">
                      <span className="px-1 py-0.5 bg-primary-50 text-primary-700 rounded text-xs font-semibold mr-1">
                        {a.student.smer} {a.student.indexNumber}/{a.student.enrollmentYear}
                      </span>
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-primary-50 text-primary-700 rounded text-xs font-medium">
                      #{a.session.sessionNumber}
                    </span>
                  </td>
                  <td className="px-4 py-3 hidden lg:table-cell">
                    <TypeBadge type={a.session.sessionType as SessionType} />
                  </td>
                  <td className="px-4 py-3 text-gray-400 text-xs hidden md:table-cell">
                    {new Date(a.recordedAt).toLocaleDateString("sr-RS", {
                      day: "2-digit", month: "2-digit", year: "numeric",
                    })}{" "}
                    {new Date(a.recordedAt).toLocaleTimeString("sr-RS", {
                      hour: "2-digit", minute: "2-digit",
                    })}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => onDeleteClick(a)}
                      disabled={deleting}
                      className="inline-flex items-center gap-1 font-(--font-mono) text-xs text-warn border border-warn px-2.5 py-1.5 hover:bg-warn/10 transition-colors disabled:opacity-50"
                    >
                      {deleting
                        ? <><span className="w-3 h-3 border border-warn border-t-transparent animate-spin" /> {t("attendanceTable.deleting")}</>
                        : <><Trash size={14} className="mt-0.5" /> {t("attendanceTable.markAbsent")}</>}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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

      {/* Mobile card view */}
      <div className="space-y-3 md:hidden">
        {sorted.map((a) => (
          <div key={a.id} className="card p-4 space-y-3" style={{ animation: "var(--animate-fade-in-up)" }}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-primary-50 flex items-center justify-center">
                  <User size={14} className="text-primary-600" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">
                    {a.student.lastName} {a.student.firstName}
                  </p>
                  <p className="text-xs text-gray-400 font-mono">
                    {a.student.smer} {a.student.indexNumber}/{a.student.enrollmentYear}
                  </p>
                </div>
              </div>
              <TypeBadge type={a.session.sessionType as SessionType} />
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-primary-50 text-primary-700 rounded font-medium">
                Termin #{a.session.sessionNumber}
              </span>
              <span className="text-gray-400">
                {new Date(a.recordedAt).toLocaleDateString("sr-RS", {
                  day: "2-digit", month: "2-digit",
                })}{" "}
                {new Date(a.recordedAt).toLocaleTimeString("sr-RS", {
                  hour: "2-digit", minute: "2-digit",
                })}
              </span>
            </div>

            <button
              onClick={() => onDeleteClick(a)}
              disabled={deleting}
              className="w-full inline-flex items-center justify-center gap-1 font-(--font-mono) text-xs text-warn border border-warn px-2.5 py-1.5 hover:bg-warn/10 transition-colors disabled:opacity-50"
            >
              {deleting
                ? <><span className="w-3 h-3 border border-warn border-t-transparent animate-spin" /> {t("attendanceTable.deleting")}</>
                : <><Trash size={14} className="mt-0.5" /> {t("attendanceTable.markAbsent")}</>}
            </button>
          </div>
        ))}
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
});
