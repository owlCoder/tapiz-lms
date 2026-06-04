// Filter strip: zero/low/all pills with a wider search input.
import { useTranslation } from "react-i18next";
import { Alert, Users, UserMinus } from "@tapizlabs/ui";
import { SearchInput } from "../../../../shared/components/shared/SearchInput";
import { Tooltip } from "@tapizlabs/ui";
import type { AbsenceFilter } from "../../../../shared/models/Absence";

interface Props {
  filter: AbsenceFilter;
  search: string;
  onFilterChange: (f: AbsenceFilter) => void;
  onSearchChange: (s: string) => void;
}

export function AbsenceFilterBar({
  filter, search,
  onFilterChange, onSearchChange,
}: Props) {
  const { t } = useTranslation("attendance");
  const FILTER_OPTIONS: { id: AbsenceFilter; label: string; icon: React.ReactNode; tooltip: string }[] = [
    { id: "zero", label: t("absences.filterZero"), icon: <UserMinus size={13} />, tooltip: t("absences.filterZeroTooltip") },
    { id: "low",  label: t("absences.filterLow"),  icon: <Alert size={13} />,     tooltip: t("absences.filterLowTooltip") },
    { id: "all",  label: t("absences.filterAll"),  icon: <Users size={13} />,     tooltip: "" },
  ];
  return (
    <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
      <div className="flex flex-wrap gap-1 rounded-xl bg-gray-100 p-1 dark:bg-gray-800">
        {FILTER_OPTIONS.map((opt) => (
          <Tooltip key={opt.id} text={opt.tooltip} position="bottom" width="max-w-[220px]">
            <button
              onClick={() => onFilterChange(opt.id)}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-all sm:px-4 sm:text-sm ${
                filter === opt.id
                  ? "bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-gray-100"
                  : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
              }`}
            >
              {opt.icon}
              {opt.label}
            </button>
          </Tooltip>
        ))}
      </div>

      <div className="w-full xl:flex-1 xl:max-w-none">
        <SearchInput
          value={search}
          onChange={onSearchChange}
          placeholder={t("absences.searchPlaceholder")}
        />
      </div>
    </div>
  );
}

