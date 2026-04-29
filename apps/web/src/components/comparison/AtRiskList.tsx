import { useState } from "react";
import { CheckCircle } from "../icons";
import { Pagination } from "../shared/Pagination";
import type { AttendanceStats } from "../../models/attendance/AttendanceStats";

const ITEMS_PER_PAGE = 6;

export interface AtRiskListProps {
  stats: AttendanceStats;
  threshold: number;
  colorTheme: "primary" | "amber";
}

export function AtRiskList({ stats, threshold, colorTheme }: AtRiskListProps) {
  const [page, setPage] = useState(1);

  const allAtRisk = stats.perStudent
    .filter((s) => stats.totalSessions - parseInt(s.count) > threshold)
    .sort((a, b) => parseInt(a.count) - parseInt(b.count));

  const totalItems = allAtRisk.length;
  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);
  const paginatedStudents = allAtRisk.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  // Dynamic colors based on theme (using Tailwind classes)
  const borderColorClass = colorTheme === "primary" ? "border-primary-200" : "border-amber-200";
  const bgColorClass = colorTheme === "primary" ? "bg-primary-50/5" : "bg-amber-50/5";
  const textColorClass = colorTheme === "primary" ? "text-primary-600" : "text-amber-600";

  if (totalItems === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center gap-2">
        <CheckCircle size={32} className="text-emerald-500" />
        <p className="text-xs font-semibold text-gray-600">Svi studenti su u normi</p>
        <p className="text-[11px] text-gray-400">Nijedan student nije prekoračio prag izostanaka</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {paginatedStudents.map((student, idx) => {
          const absences = stats.totalSessions - parseInt(student.count);
          const attendancePct = stats.totalSessions > 0
            ? Math.round((parseInt(student.count) / stats.totalSessions) * 100)
            : 0;
          const remainingAllowed = threshold - absences;

          return (
            <div
              key={student.indexNumber}
              className={`p-3 rounded-xl border ${borderColorClass} ${bgColorClass} space-y-1.5`}
              style={{ animation: "var(--animate-fade-in-up)", animationDelay: `${idx * 50}ms` }}
            >
              <p className="text-xs font-semibold text-gray-800 truncate">
                {student.firstName} {student.lastName}
              </p>
              <p className="text-[10px] text-gray-600 truncate font-mono">
                {student.smer} / {student.indexNumber}
              </p>
              <div className="flex justify-between items-baseline">
                <span className="text-[11px] text-gray-600">
                  {student.count}/{stats.totalSessions} term.
                </span>
                <span className="text-sm font-bold text-red-600">{attendancePct}%</span>
              </div>
              <p className={`text-[9px] ${textColorClass}`}>
                još {remainingAllowed < 0 ? 0 : remainingAllowed} dozvoljeno
              </p>
            </div>
          );
        })}
      </div>
      {totalPages > 1 && (
        <div className="mt-4 pt-2">
          <Pagination
            page={page}
            totalPages={totalPages}
            onChange={setPage}
            totalItems={totalItems}
            pageSize={ITEMS_PER_PAGE}
          />
        </div>
      )}
    </div>
  );
}