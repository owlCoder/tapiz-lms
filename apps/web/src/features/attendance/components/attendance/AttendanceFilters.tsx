// Filter bar for the attendances list: search, date, session-number, and session-type selectors.
import { useTranslation } from "react-i18next";
import { Search, X } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { TypeFilterBar } from "../sessions/TypeFilterBar";
import type { SessionType } from "../../../../constants/SessionTypes";

interface AttendanceFiltersProps {
  search: string;
  onSearchChange: (val: string) => void;
  filterDate: string;
  onDateChange: (val: string) => void;
  filterSessionNumber: number | null;
  onSessionNumberChange: (val: number | null) => void;
  sessionOptions: number[];
  filterSessionType: SessionType | null;          
  onSessionTypeChange: (val: SessionType | null) => void;
  availableSessionTypes: Set<SessionType>;       
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}

export function AttendanceFilters({
  search,
  onSearchChange,
  filterDate,
  onDateChange,
  filterSessionNumber,
  onSessionNumberChange,
  sessionOptions,
  filterSessionType,
  onSessionTypeChange,
  availableSessionTypes,
  hasActiveFilters,
  onClearFilters,
}: AttendanceFiltersProps) {
  const { t } = useTranslation("attendance");
  return (
    <div className="flex flex-col gap-3">
      {/* Responsive row: stacks on mobile, row on desktop */}
      <div className="flex flex-wrap items-center gap-2 gap-y-4">
        {/* Search – full width on mobile, fixed width on desktop */}
        <div className="relative w-full sm:w-64">
          <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
            <Search size={14} className="text-gray-400" />
          </div>
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t("filters.searchPlaceholder")}
            className="input-field pl-9 text-sm w-full"
          />
        </div>

        {/* Date picker – half width on mobile, fixed width on desktop */}
        <div className="flex-1 sm:flex-initial sm:w-40">
          <input
            type="date"
            value={filterDate}
            onChange={(e) => onDateChange(e.target.value)}
            className="input-field text-sm w-full"
          />
        </div>

        {/* Session number select – half width on mobile, fixed width on desktop */}
        <div className="flex-1 sm:flex-initial sm:w-40">
          <select
            className="input-field text-sm w-full"
            value={filterSessionNumber ?? ""}
            onChange={(e) => onSessionNumberChange(e.target.value ? Number(e.target.value) : null)}
            disabled={sessionOptions.length === 0}
          >
            <option value="">{t("filters.allSessions")}</option>
            {sessionOptions.map(num => (
              <option key={num} value={num}>{t("filters.sessionNumber", { number: num })}</option>
            ))}
          </select>
        </div>

        {/* Clear filters button – pushed right on desktop, wraps on mobile */}
        {hasActiveFilters && (
          <Button variant="ghost" onClick={onClearFilters} className="text-sm sm:ml-auto">
            <X size={14} className="mr-1" />
            {t("filters.clearFilters")}
          </Button>
        )}
      </div>

      {/* Session type filter bar */}
      {availableSessionTypes.size > 0 && (
        <TypeFilterBar
          active={filterSessionType}
          available={availableSessionTypes}
          onChange={onSessionTypeChange}
        />
      )}
    </div>
  );
}