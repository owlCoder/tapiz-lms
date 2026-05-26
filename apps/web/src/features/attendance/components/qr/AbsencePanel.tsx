// Full QR no-show report for one subject: stats, filters, table, CSV export.
import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useAbsences } from "../../hooks/useAbsences";
import { AbsenceStatsBar } from "./AbsenceStatsBar";
import { AbsenceFilterBar } from "./AbsenceFilterBar";
import { AbsenceTable } from "./absence-table";
import { EmptyState } from "../../../../shared/components/shared/EmptyState";
import { SkeletonTable } from "../../../../shared/components/ui/skeleton/TableSkeletons";
import type { AbsenceFilter } from "../../../../shared/models/Absence";
import type { Subject } from "../../../../shared/models/Subject";
import { UserMinus } from "../../../../shared/components/icons";

const PAGE_SIZE = 15;

function useFilterLabels(): Record<AbsenceFilter, string> {
  const { t } = useTranslation("attendance");
  return {
    zero: t("absences.filterZero"),
    low:  t("absences.filterLow"),
    all:  t("absences.filterAll"),
  };
}

interface Props {
  subject: Subject;
}

function exportToCsv(
  students: ReturnType<typeof useAbsences>["report"],
  subjectName: string,
  totalSessions: number,
) {
  const header = ["Prezime", "Ime", "Smer", "Indeks", "God. upisa", `Prisustvo (/${totalSessions})`].join(",");
  const rows = students.map((s) =>
    [s.lastName, s.firstName, s.smer, s.indexNumber, s.enrollmentYear, s.attendedSessions].join(",")
  );
  const csv = [header, ...rows].join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `izostanci-${subjectName.replace(/\s+/g, "-").toLowerCase()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function AbsencePanel({ subject }: Props) {
  const { t } = useTranslation("attendance");
  const FILTER_LABELS = useFilterLabels();
  const [filter, setFilter]     = useState<AbsenceFilter>("zero");
  const [search, setSearch]     = useState("");
  const [page, setPage]         = useState(1);
  const [exporting, setExporting] = useState(false);

  const { report, isLoading, totalEnrolled, totalSessions } = useAbsences(subject.id, filter);

  const filtered = useMemo(() => {
    if (!search.trim()) return report;
    const q = search.toLowerCase();
    return report.filter(
      (s) =>
        s.lastName.toLowerCase().includes(q) ||
        s.firstName.toLowerCase().includes(q) ||
        String(s.indexNumber).includes(q) ||
        s.smer.toLowerCase().includes(q),
    );
  }, [report, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleFilterChange = (f: AbsenceFilter) => { setFilter(f); setSearch(""); setPage(1); };
  const handleSearchChange = (s: string)        => { setSearch(s); setPage(1); };
  const handleExport = async () => {
    setExporting(true);
    try { exportToCsv(filtered, subject.name, totalSessions); }
    finally { setTimeout(() => setExporting(false), 500); }
  };

  if (isLoading) return <SkeletonTable rows={6} />;

  if (totalSessions === 0) {
    return (
      <EmptyState
        icon={<UserMinus size={28} className="text-gray-400" />}
        message={t("absences.noSessions")}
      />
    );
  }

  return (
    <div className="space-y-4">
      <AbsenceStatsBar
        totalEnrolled={totalEnrolled}
        noShowCount={report.length}
        totalSessions={totalSessions}
        filterLabel={FILTER_LABELS[filter]}
      />

      <AbsenceFilterBar
        filter={filter}
        search={search}
        exporting={exporting}
        hasData={filtered.length > 0}
        onFilterChange={handleFilterChange}
        onSearchChange={handleSearchChange}
        onExport={handleExport}
      />

      <AbsenceTable
        students={paginated}
        totalItems={filtered.length}
        totalSessions={totalSessions}
        page={page}
        totalPages={totalPages}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />
    </div>
  );
}
