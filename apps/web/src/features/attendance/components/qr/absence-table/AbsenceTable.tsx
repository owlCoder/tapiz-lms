import { useTranslation } from "react-i18next";
import { DataTable, type Column } from "../../../../../shared/components/ui/table";
import { NoStudentsState } from "../../../../../shared/components/shared/NoStudentsState";
import { Pagination } from "../../../../../shared/components/shared/Pagination";
import { AttendanceBar } from "./AttendanceBar";
import { TypeBreakdown } from "./TypeBreakdown";
import type { AbsenceTableProps, SortKey } from "./types";
import type { AbsenceStudent } from "../../../../../shared/models/Absence";
import { formatIndex, sortStudents } from "./utils";
import { useState } from "react";
import type { SortDir } from "./types";

export function AbsenceTable({ students, totalItems, totalSessions, page, totalPages, pageSize, onPageChange }: AbsenceTableProps) {
  const { t } = useTranslation("attendance");
  const [sortKey, setSortKey] = useState<SortKey>("attendance");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((dir) => (dir === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(key);
    setSortDir("asc");
  };

  const sortedStudents = sortStudents(students, sortKey, sortDir);

  const columns: Column<AbsenceStudent>[] = [
    {
      id: "name",
      header: t("absences.colStudent"),
      cell: (s) => <p className="font-semibold text-txt-1">{s.lastName} {s.firstName}</p>,
      sortable: true,
      sortAccessor: (s) => `${s.lastName} ${s.firstName}`,
    },
    {
      id: "index",
      header: t("absences.colIndex"),
      cell: (s) => <span className="font-mono text-[11px] text-txt-2">{formatIndex(s)}</span>,
      sortable: true,
      sortAccessor: (s) => `${s.smer} ${s.enrollmentYear} ${s.indexNumber}`,
    },
    {
      id: "attendance",
      header: t("absences.colAttendance"),
      cell: (s) => <AttendanceBar attended={s.attendedSessions} total={totalSessions} />,
      sortable: true,
      sortAccessor: (s) => s.attendedSessions,
    },
    {
      id: "byType",
      header: t("absences.colByType"),
      cell: (s) => <TypeBreakdown byType={s.byType} />,
    },
  ];

  if (sortedStudents.length === 0) {
    return (
      <div className="border border-border bg-ink-200">
        <NoStudentsState message={t("absences.noResults")} />
      </div>
    );
  }

  return (
    <DataTable<AbsenceStudent>
      data={sortedStudents}
      columns={columns}
      rowKey={(s) => String(s.id)}
      serverSort={{
        field: sortKey,
        dir: sortDir,
        onSort: (field) => toggleSort(field as SortKey),
      }}
      mobileCard={(s) => {
        const missedAll = s.attendedSessions === 0;
        return (
          <div className="flex flex-col gap-2 p-4 border-b border-border">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-semibold text-[13px] text-txt-1">{s.lastName} {s.firstName}</p>
                <p className="font-mono text-[10px] text-txt-4 mt-0.5">{formatIndex(s)}</p>
              </div>
              <span
                className={`font-mono text-[10px] font-bold px-2 py-0.5 border ${
                  missedAll ? "border-warn/40 bg-warn/8 text-warn" : "border-[#ffb45066] bg-[#ffb4500f] text-[#ffb450]"
                }`}
              >
                {s.attendedSessions}/{totalSessions}
              </span>
            </div>
            <AttendanceBar attended={s.attendedSessions} total={totalSessions} />
            <TypeBreakdown byType={s.byType} />
          </div>
        );
      }}
      footer={
        <div className="px-4 py-2">
          <Pagination page={page} totalPages={totalPages} onChange={onPageChange} totalItems={totalItems} pageSize={pageSize} />
        </div>
      }
    />
  );
}
