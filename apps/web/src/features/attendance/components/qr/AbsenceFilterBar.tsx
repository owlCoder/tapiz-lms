// Filter strip: zero/low/all pills with icons, search input, CSV export button.
import { useTranslation } from "react-i18next";
import { Download, Alert, Users, UserMinus } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { SearchInput } from "../../../../shared/components/shared/SearchInput";
import { Tooltip } from "../../../../shared/components/ui/Tooltip";
import type { AbsenceFilter } from "../../../../shared/models/Absence";

interface Props {
  filter: AbsenceFilter;
  search: string;
  exporting: boolean;
  hasData: boolean;
  onFilterChange: (f: AbsenceFilter) => void;
  onSearchChange: (s: string) => void;
  onExport: () => void;
}

export function AbsenceFilterBar({
  filter, search, exporting, hasData,
  onFilterChange, onSearchChange, onExport,
}: Props) {
  const { t } = useTranslation("attendance");
  const FILTER_OPTIONS: { id: AbsenceFilter; label: string; icon: React.ReactNode; tooltip: string }[] = [
    { id: "zero", label: t("absences.filterZero"), icon: <UserMinus size={13} />, tooltip: t("absences.filterZeroTooltip") },
    { id: "low",  label: t("absences.filterLow"),  icon: <Alert size={13} />,     tooltip: t("absences.filterLowTooltip") },
    { id: "all",  label: t("absences.filterAll"),  icon: <Users size={13} />,     tooltip: "" },
  ];
  return (
    <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
      {/* Filter tabs — same style as SubjectDetailPanel / AttendancesPage */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
        {FILTER_OPTIONS.map((opt) => (
          <Tooltip key={opt.id} text={opt.tooltip} position="bottom" width="max-w-[220px]">
            <button
              onClick={() => onFilterChange(opt.id)}
              className={`px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
                filter === opt.id
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {opt.icon}
              {opt.label}
            </button>
          </Tooltip>
        ))}
      </div>

      <div className="flex gap-2 w-full sm:w-auto">
        <div className="flex-1 sm:w-56">
          <SearchInput
            value={search}
            onChange={onSearchChange}
            placeholder={t("absences.searchPlaceholder")}
          />
        </div>
        <Button
          variant="outline-secondary"
          onClick={onExport}
          loading={exporting}
          disabled={!hasData}
          icon={<Download size={14} />}
        >
          CSV
        </Button>
      </div>
    </div>
  );
}
