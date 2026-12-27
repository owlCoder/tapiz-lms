import { Book, Calendar, RotateCcw } from "@tapizlabs/ui";
import { SearchInput } from "../../../shared/components/shared/SearchInput";
import { FilterChip } from "../../../shared/components/ui/FilterChip";
import { useNamespace } from "../../../i18n/useNamespace";

interface StudentFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  years: number[];
  activeYears: ReadonlySet<number>;
  onToggleYear: (year: number) => void;
  majors: string[];
  activeMajors: ReadonlySet<string>;
  onToggleMajor: (major: string) => void;
  /** Present while something narrows the list. */
  onClear?: () => void;
}

/** Search, enrollment year and major above a list of students. */
export function StudentFilters({ search, onSearchChange, years, activeYears, onToggleYear, majors, activeMajors, onToggleMajor, onClear }: StudentFiltersProps) {
  const { t } = useNamespace("subjects");
  const showYears = years.length > 1 || activeYears.size > 0;
  const showMajors = majors.length > 1 || activeMajors.size > 0;

  return (
    <div className="space-y-2">
      <SearchInput value={search} onChange={onSearchChange} placeholder={t("enrollment.searchPlaceholder")} />
      {(showYears || showMajors || onClear) && (
        <div className="flex flex-wrap items-center gap-1.5">
          {showYears && years.map((year) => (
            <FilterChip key={year} icon={<Calendar size={13} />} label={year} active={activeYears.has(year)} onClick={() => onToggleYear(year)} />
          ))}
          {showMajors && majors.map((major) => (
            <FilterChip key={major} icon={<Book size={13} />} label={major} active={activeMajors.has(major)} onClick={() => onToggleMajor(major)} />
          ))}
          {onClear && (
            <button type="button" onClick={onClear} className="inline-flex h-8 cursor-pointer items-center gap-1.5 px-2 text-xs font-semibold text-txt-3 hover:text-txt-1">
              <RotateCcw size={13} />
              {t("enrollment.clearFilter")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
