// Paginated table of per-student attendance statistics with search and sort.
// Uses server-side pagination when no session-type filter is active;
// falls back to client-side when a filtered AttendanceStats override is provided.
import { useState } from "react";
import { StudentStatsRowDesktop } from "./StudentStatsRowDesktop";
import { NoStudentsState } from "../../../../shared/components/shared/NoStudentsState";
import { StudentStatsMobile } from "./StudentStatsMobile";
import { useStudentStatsPaged } from "../../../../features/attendance/hooks/useAttendanceQueries";
import { useStudentStatsData } from "../../hooks/useStudentStatsData";
import { AttendanceStats } from "../../../../shared/models/AttendanceStats";
import { SortKey, SortDir } from "../../../../shared/types/StatsRow";
import { SearchInput } from "../../../../shared/components/shared/SearchInput";
import { StudentTableHeader } from "./StudentTableHeader";
import { Pagination } from "../../../../shared/components/shared/Pagination";
import { useNamespace } from "../../../../i18n/useNamespace";

const PAGE_SIZE = 20;

interface Props {
  subjectId: number;
  absenceThreshold: number;
  totalSessions: number;
  /** When a session-type filter is active the parent passes pre-filtered stats; triggers client-side mode. */
  filteredStats?: AttendanceStats;
}

export function StudentStatsTable({ subjectId, absenceThreshold, totalSessions, filteredStats }: Props) {
  const { t } = useNamespace('analytics');
  const [sortKey, setSortKey] = useState<SortKey>("index");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  // Server-side path
  const serverQuery = useStudentStatsPaged(
    filteredStats ? null : subjectId,
    page,
    PAGE_SIZE,
    search || undefined,
    sortKey,
    sortDir,
    absenceThreshold,
  );

  // Client-side path (only when sessionTypeFilter is active)
  const clientRows = useStudentStatsData(
    filteredStats ?? { totalStudents: 0, totalSessions: 0, totalAttendances: 0, perSession: [], perStudent: [] },
    absenceThreshold,
    search,
    sortKey,
    sortDir,
  );

  const isClientMode = !!filteredStats;

  const pagedRows = isClientMode
    ? (() => {
        const safePage = Math.min(page, Math.max(1, Math.ceil(clientRows.length / PAGE_SIZE)));
        return clientRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
      })()
    : (serverQuery.data?.data ?? []);

  const totalItems = isClientMode ? clientRows.length : (serverQuery.data?.total ?? 0);
  const totalPages = Math.ceil(totalItems / PAGE_SIZE);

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

  const dimmed = !isClientMode && serverQuery.isPlaceholderData;

  return (
    <>
      <div className="pb-4">
        <SearchInput value={search} onChange={handleSearch} placeholder={t("table.searchPlaceholder")} />
      </div>

      <div className={`card overflow-hidden p-0 transition-opacity duration-150 ${dimmed ? "opacity-60" : ""}`}>
        <StudentStatsMobile
          rows={pagedRows}
          totalSessions={totalSessions}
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
                    <NoStudentsState message={t("table.noResults")} className="py-6" />
                  </td>
                </tr>
              )}

              {pagedRows.map((student, idx) => (
                <StudentStatsRowDesktop
                  key={`${student.indexNumber}-${student.enrollmentYear}-${idx}`}
                  student={student}
                  index={(page - 1) * PAGE_SIZE + idx}
                  totalSessions={totalSessions}
                  animationDelay={idx * 20}
                />
              ))}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-4 pb-4">
            <Pagination
              page={page}
              totalPages={totalPages}
              onChange={setPage}
              totalItems={totalItems}
              pageSize={PAGE_SIZE}
            />
          </div>
        )}
      </div>
    </>
  );
}
