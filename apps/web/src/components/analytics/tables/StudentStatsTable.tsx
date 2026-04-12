import { useState } from "react";
import { StudentStatsRow } from "./StudentStatsRow";
import { StudentTableHeader } from "./StudentTableHeader";
import { useStudentStatsData } from "../../../hooks/useStudentStatsData";
import { AttendanceStats } from "../../../models/attendance/AttendanceStats";
import { SortKey, SortDir } from "../../../types/StatsRow";
import { StudentSearchInput } from "./StudentSearchInput";

interface Props {
  stats: AttendanceStats;
  absenceThreshold: number;
}

export function StudentStatsTable({ stats, absenceThreshold }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>("index");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [search, setSearch] = useState("");

  const rows = useStudentStatsData(stats, absenceThreshold, search, sortKey, sortDir);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "index" ? "asc" : "desc");
    }
  };

  return (
    <div className="card overflow-hidden p-0">
      <div className="px-4 py-3 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center gap-3">
        <h3 className="text-sm font-semibold text-gray-700 flex-1">
          Detaljna lista studenata
        </h3>
        <StudentSearchInput value={search} onChange={setSearch} />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <StudentTableHeader sortKey={sortKey} sortDir={sortDir} onToggleSort={toggleSort} />
          <tbody className="divide-y divide-gray-50">
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center py-8 text-gray-400 text-sm">
                  Nema rezultata.
                </td>
              </tr>
            )}
            {rows.map((student, idx) => (
              <StudentStatsRow
                key={`${student.indexNumber}-${student.enrollmentYear}-${idx}`}
                student={student}
                index={idx}
                totalSessions={stats.totalSessions}
                animationDelay={idx * 20}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}