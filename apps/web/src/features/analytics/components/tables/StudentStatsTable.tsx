// Paginated table of per-student attendance statistics with search and sort.
// Uses server-side pagination when no session-type filter is active;
// falls back to client-side when a filtered AttendanceStats override is provided.
import { useCallback, useMemo, useState } from "react";
import { NoStudentsState } from "../../../../shared/components/shared/NoStudentsState";
import { useStudentStatsPaged } from "../../../../features/attendance";
import { useStudentStatsData } from "../../hooks/useStudentStatsData";
import { AttendanceStats } from "../../../../shared/models/AttendanceStats";
import { SortKey, SortDir, Row } from "../../../../shared/types/StatsRow";
import { SearchInput } from "../../../../shared/components/shared/SearchInput";
import { Pagination } from "../../../../shared/components/shared/Pagination";
import { useNamespace } from "../../../../i18n/useNamespace";
import { StatusBadge } from "../../../../shared/components/ui/feedback/StatusBadge";
import { DataTable } from "../../../../shared/components/ui/table";
import type { Column } from "../../../../shared/components/ui/table";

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

  const pagedRows = useMemo(() => {
    if (!isClientMode) return serverQuery.data?.data ?? [];
    const safePage = Math.min(page, Math.max(1, Math.ceil(clientRows.length / PAGE_SIZE)));
    return clientRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  }, [isClientMode, clientRows, serverQuery.data, page]);

  const totalItems = isClientMode ? clientRows.length : (serverQuery.data?.total ?? 0);
  const totalPages = Math.ceil(totalItems / PAGE_SIZE);

  const toggleSort = useCallback((key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "index" ? "asc" : "desc");
    }
    setPage(1);
  }, [sortKey]);

  const handleSearch = (val: string) => {
    setSearch(val);
    setPage(1);
  };

  const dimmed = !isClientMode && serverQuery.isPlaceholderData;

  const columns = useMemo<Column<Row>[]>(
    () => [
      {
        id: "rowNum",
        header: "#",
        cell: (row) => {
          const idx = pagedRows.indexOf(row);
          return <span className="text-gray-400 text-xs">{(page - 1) * PAGE_SIZE + idx + 1}</span>;
        },
      },
      {
        id: "student",
        header: t("table.student"),
        sortable: true,
        cell: (row) => <span className="font-medium text-gray-900">{row.lastName} {row.firstName}</span>,
      },
      {
        id: "index",
        header: t("table.index"),
        sortable: true,
        cell: (row) => (
          <span className="px-1.5 py-0.5 bg-primary-50 text-primary-700 rounded text-xs font-semibold font-mono">
            {row.smer} {row.indexNumber}/{row.enrollmentYear}
          </span>
        ),
      },
      {
        id: "count",
        header: t("table.attendance"),
        sortable: true,
        cell: (row) => (
          <span className="text-xs text-gray-500 font-mono">{row.count}/{totalSessions}</span>
        ),
      },
      {
        id: "ratio",
        header: t("table.percent"),
        sortable: true,
        cell: (row) => {
          const ok = row.status === "Ispunio";
          const warn = row.status === "Rizik";
          const ratioColor = ok ? "var(--color-primary-700)" : warn ? "#d97706" : "#dc2626";
          return (
            <span className="font-mono text-xs font-semibold" style={{ color: ratioColor }}>
              {row.ratio}%
            </span>
          );
        },
      },
      {
        id: "status",
        header: t("table.status"),
        sortable: true,
        cell: (row) => <StatusBadge status={row.status} />,
      },
    ],
    [t, totalSessions, pagedRows, page],
  );

  const serverSort = useMemo(
    () => ({
      field: sortKey,
      dir: sortDir,
      onSort: (field: string) => toggleSort(field as SortKey),
    }),
    [sortKey, sortDir, toggleSort],
  );

  const footer =
    totalPages > 1 ? (
      <div className="px-4 pb-4">
        <Pagination
          page={page}
          totalPages={totalPages}
          onChange={setPage}
          totalItems={totalItems}
          pageSize={PAGE_SIZE}
        />
      </div>
    ) : undefined;

  return (
    <>
      <div className="pb-4">
        <SearchInput value={search} onChange={handleSearch} placeholder={t("table.searchPlaceholder")} />
      </div>

      <div className={`card overflow-hidden p-0 transition-opacity duration-150 ${dimmed ? "opacity-60" : ""}`}>
        <DataTable<Row>
          data={pagedRows}
          columns={columns}
          rowKey={(row) => `${row.indexNumber}-${row.enrollmentYear}`}
          emptyState={<NoStudentsState message={t("table.noResults")} className="py-6" />}
          serverSort={serverSort}
          mobileCard={(row) => {
            const idx = pagedRows.indexOf(row);
            const ok = row.status === "Ispunio";
            const warn = row.status === "Rizik";
            const ratioColor = ok ? "var(--color-primary-700)" : warn ? "#d97706" : "#dc2626";
            const cardBg = idx % 2 === 0 ? "bg-white" : "bg-gray-50";
            return (
              <div className={`${cardBg} border-b border-gray-200 p-4 space-y-3 hover:bg-gray-50/70 transition-all`}>
                <div className="flex items-start justify-between">
                  <div>
                    <span className="px-1.5 py-0.5 bg-primary-50 text-primary-700 rounded text-xs -ml-1 font-semibold">
                      {row.smer} {row.indexNumber}/{row.enrollmentYear}
                    </span>
                    <div className="font-medium text-gray-900 mt-1">
                      {row.lastName} {row.firstName}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 pt-2 text-xs">
                  <div>
                    <div className="text-gray-400">Prisustva</div>
                    <div className="font-mono text-gray-600">{row.count}/{totalSessions}</div>
                  </div>
                  <div>
                    <div className="text-gray-400">Procenat</div>
                    <div className="font-semibold font-mono" style={{ color: ratioColor }}>{row.ratio}%</div>
                  </div>
                  <div>
                    <div className="text-gray-400">Status</div>
                    <StatusBadge status={row.status} />
                  </div>
                </div>
              </div>
            );
          }}
          footer={footer}
        />
      </div>
    </>
  );
}

