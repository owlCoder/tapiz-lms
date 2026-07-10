// Filter strip: zero/low/all segmented tabs with a wider search input.
import { useTranslation } from "react-i18next";
import { Info, Users, UserMinus } from "@tapizlabs/ui";
import { SearchInput } from "../../../../shared/components/shared/SearchInput";
import { Tooltip } from "@tapizlabs/ui";
import type { AbsenceFilter } from "../../../../shared/models/Absence";
import { SegmentedTabs } from "../../../../shared/components/ui/segmentedTabs";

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
  const items = [
    {
      id: "zero" as const,
      icon: <UserMinus size={13} />,
      label: (
        <Tooltip text={t("absences.filterZeroTooltip")} position="bottom" width="max-w-[220px]">
          <span className="whitespace-nowrap">{t("absences.filterZero")}</span>
        </Tooltip>
      ),
    },
    {
      id: "low" as const,
      icon: <Info size={13} />,
      label: (
        <Tooltip text={t("absences.filterLowTooltip")} position="bottom" width="max-w-[220px]">
          <span className="whitespace-nowrap">{t("absences.filterLow")}</span>
        </Tooltip>
      ),
    },
    {
      id: "all" as const,
      icon: <Users size={13} />,
      label: <span className="whitespace-nowrap">{t("absences.filterAll")}</span>,
    },
  ];

  return (
    <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
      <SegmentedTabs activeId={filter} onChange={onFilterChange} items={items} />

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
