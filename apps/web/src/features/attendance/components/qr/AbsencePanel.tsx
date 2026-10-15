// Full QR no-show report for one subject: stats, filters, and table.
import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useAbsences } from "../../hooks/useAbsences";
import { AbsenceStatsBar } from "./AbsenceStatsBar";
import { AbsenceFilterBar } from "./AbsenceFilterBar";
import { AbsenceTable } from "./absence-table";
import { EmptyState } from "@tapizlabs/ui";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import type { AbsenceFilter } from "../../../../shared/models/Absence";
import type { Subject } from "../../../../shared/models/Subject";
import { UserMinus } from "@tapizlabs/ui";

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

export function AbsencePanel({ subject }: Props) {
  const { t } = useTranslation("attendance");
  const FILTER_LABELS = useFilterLabels();
  const [filter, setFilter]     = useState<AbsenceFilter>("zero");
  const [search, setSearch]     = useState("");
  const [page, setPage]         = useState(1);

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

  if (isLoading) return <PageLoadingState />;

  if (totalSessions === 0) {
    return (
      <EmptyState glyph="attendance"
        icon={<UserMinus size={28} className="text-txt-3" />}
        title={t("absences.noSessionsTitle")}
        description={t("absences.noSessionsBody")}
        size="large"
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
        onFilterChange={handleFilterChange}
        onSearchChange={handleSearchChange}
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
