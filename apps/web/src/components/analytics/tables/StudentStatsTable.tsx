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
import { Pagination } from "../../shared/Pagination";

const PAGE_SIZE = 20;

interface Props {
  stats: AttendanceStats;
  absenceThreshold: number;
}

export function StudentStatsTable({ stats, absenceThreshold }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>("index");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const rows = useStudentStatsData(
    stats,
    absenceThreshold,
    search,
    sortKey,
    sortDir
  );

  const totalPages = Math.ceil(rows.length / PAGE_SIZE);
  const safePage = Math.min(page, Math.max(1, totalPages));
  const pagedRows = rows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "index" ? "asc" : "desc");
    }
    setPage(1);
  };

  const handleSearch = (val: string) => {
    setSearch(val);
    setPage(1);
  };

  return (
    <>
      <div className="pb-4">
        <StudentSearchInput value={search} onChange={handleSearch} />
      </div>

      <div className="card overflow-hidden p-0">
        <StudentStatsMobile
          rows={pagedRows}
          totalSessions={stats.totalSessions}
        />

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <StudentTableHeader
              sortKey={sortKey}
              sortDir={sortDir}
              onToggleSort={toggleSort}
            />

            <tbody className="divide-y divide-primary-50">
              {pagedRows.length === 0 && (
                <tr>
                  <td colSpan={6}>
                    <NoStudentsState message="Nema rezultata za uneti filter." className="py-6" />
                  </td>
                </tr>
              )}

              {pagedRows.map((student, idx) => (
                <StudentStatsRowDesktop
                  key={`${student.indexNumber}-${student.enrollmentYear}-${idx}`}
                  student={student}
                  index={(safePage - 1) * PAGE_SIZE + idx}
                  totalSessions={stats.totalSessions}
                  animationDelay={idx * 20}
                />
              ))}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-4 pb-4">
            <Pagination
              page={safePage}
              totalPages={totalPages}
              onChange={setPage}
              totalItems={rows.length}
              pageSize={PAGE_SIZE}
            />
          </div>
        )}
      </div>
    </>
  );
}
