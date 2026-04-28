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

  const borderColor = colorTheme === "primary" ? "border-red-200" : "border-amber-200";

  if (totalItems === 0) {
    return (
      <div className="text-center py-8 text-gray-400">
        <CheckCircle size={32} className="mx-auto mb-2 text-emerald-400" />
        <p className="text-sm">Svi studenti su u normi</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {paginatedStudents.map((s) => {
          const absences = stats.totalSessions - parseInt(s.count);
          const pctVal =
            stats.totalSessions > 0
              ? Math.round((parseInt(s.count) / stats.totalSessions) * 100)
              : 0;
          return (
            <div
              key={s.indexNumber}
              className={`flex items-center justify-between p-2 rounded-lg bg-red-50 border ${borderColor}`}
            >
              <div>
                <p className="text-xs font-medium text-gray-800">
                  {s.firstName} {s.lastName}
                </p>
                <p className="text-[10px] text-gray-500">
                  {s.smer}/{s.indexNumber}
                </p>
              </div>
              <div className="text-right">
                <span className="text-xs font-bold text-red-600">{absences} izost.</span>
                <p className="text-[10px] text-gray-400">{pctVal}% prisustva</p>
              </div>
            </div>
          );
        })}
      </div>
      {totalPages > 1 && (
        <Pagination
          page={page}
          totalPages={totalPages}
          onChange={setPage}
          totalItems={totalItems}
          pageSize={ITEMS_PER_PAGE}
        />
      )}
    </div>
  );
}
