// Filter strip: zero/low/all pills with a wider search input.
import { useTranslation } from "react-i18next";
import { Info, Users, UserMinus } from "@tapizlabs/ui";
import { SearchInput } from "../../../../shared/components/shared/SearchInput";
import { Tooltip } from "@tapizlabs/ui";
import type { AbsenceFilter } from "../../../../shared/models/Absence";
import {
  segmentedTabButtonClass,
  segmentedTabContainerClass,
  segmentedTabIconClass,
} from "../../../../shared/components/ui/segmentedTabStyles";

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
    { id: "low",  label: t("absences.filterLow"),  icon: <Info size={13} />,     tooltip: t("absences.filterLowTooltip") },
    { id: "all",  label: t("absences.filterAll"),  icon: <Users size={13} />,     tooltip: "" },
  ];
  return (
    <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
      <div className={segmentedTabContainerClass}>
        {FILTER_OPTIONS.map((opt) => (
          <Tooltip key={opt.id} text={opt.tooltip} position="bottom" width="max-w-[220px]">
            <button
              onClick={() => onFilterChange(opt.id)}
              className={`${segmentedTabButtonClass({ active: filter === opt.id })} whitespace-nowrap sm:px-4 sm:text-sm`}
            >
              <span className={segmentedTabIconClass(filter === opt.id)}>{opt.icon}</span>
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


