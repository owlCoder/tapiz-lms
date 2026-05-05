// Paginated table of per-student attendance statistics with search and sort.
import { useState } from "react";
import { StudentStatsRowDesktop } from "./StudentStatsRowDesktop";
import { NoStudentsState } from "../../shared/NoStudentsState";
import { StudentStatsMobile } from "./StudentStatsMobile";
import { useStudentStatsData } from "../../../hooks/useStudentStatsData";
import { AttendanceStats } from "../../../models/attendance/AttendanceStats";
import { SortKey, SortDir } from "../../../types/StatsRow";
import { StudentSearchInput } from "./StudentSearchInput";
import { StudentTableHeader } from "./StudentTableHeader";

interface Props {
  stats: AttendanceStats;
  absenceThreshold: number;
}

export function StudentStatsTable({ stats, absenceThreshold }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>("index");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [search, setSearch] = useState("");

  const rows = useStudentStatsData(
    stats,
    absenceThreshold,
    search,
    sortKey,
    sortDir
  );

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "index" ? "asc" : "desc");
    }
  };

  return (
    <>
      <div className="pb-4">
        <StudentSearchInput value={search} onChange={setSearch} />
      </div>

      <div className="card overflow-hidden p-0">

        {}
        <StudentStatsMobile
          rows={rows}
          totalSessions={stats.totalSessions}
        />

        {}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <StudentTableHeader
              sortKey={sortKey}
              sortDir={sortDir}
              onToggleSort={toggleSort}
            />

            <tbody className="divide-y divide-primary-50">
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6}>
                    <NoStudentsState message="Nema rezultata za uneti filter." className="py-6" />
                  </td>
                </tr>
              )}

              {rows.map((student, idx) => (
                <StudentStatsRowDesktop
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
    </>
  );
}
