import { useState } from "react";
import { useTranslation } from "react-i18next";
import { NoStudentsState } from "../../../../../shared/components/shared/NoStudentsState";
import { Pagination } from "../../../../../shared/components/shared/Pagination";
import { AbsenceDesktopTable } from "./AbsenceDesktopTable";
import { AbsenceMobileList } from "./AbsenceMobileList";
import type { AbsenceTableProps, SortDir, SortKey } from "./types";
import { sortStudents } from "./utils";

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

  if (sortedStudents.length === 0) {
    return (
      <div className="border border-border bg-ink-200">
        <NoStudentsState message={t("absences.noResults")} />
      </div>
    );
  }

  return (
    <div className="border border-border bg-ink-200">
      <AbsenceDesktopTable
        students={sortedStudents}
        totalSessions={totalSessions}
        sortKey={sortKey}
        sortDir={sortDir}
        onToggleSort={toggleSort}
        labels={{
          student: t("absences.colStudent"),
          index: t("absences.colIndex"),
          attendance: t("absences.colAttendance"),
          byType: t("absences.colByType"),
        }}
      />
      <AbsenceMobileList students={sortedStudents} totalSessions={totalSessions} />
      <div className="px-4 py-2">
        <Pagination page={page} totalPages={totalPages} onChange={onPageChange} totalItems={totalItems} pageSize={pageSize} />
      </div>
    </div>
  );
}
