// Filter bar for the attendances list: search, date, session-number, and session-type selectors.
import { Search, X } from "../../components/icons";
import { Button } from "../../components/ui/forms/Button";
import { TypeFilterBar } from "../sessions/TypeFilterBar";
import type { SessionType } from "../../constants/SessionTypes";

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
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-64">
          <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
            <Search size={14} className="text-gray-400" />
          </div>
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Pretražite studente..."
            className="input-field pl-9 text-sm w-full"
          />
        </div>
        <input
          type="date"
          value={filterDate}
          onChange={(e) => onDateChange(e.target.value)}
          className="input-field text-sm w-40"
        />
        <select
          className="input-field text-sm w-40"
          value={filterSessionNumber ?? ""}
          onChange={(e) => onSessionNumberChange(e.target.value ? Number(e.target.value) : null)}
          disabled={sessionOptions.length === 0}
        >
          <option value="">Svi termini</option>
          {sessionOptions.map(num => (
            <option key={num} value={num}>Termin #{num}</option>
          ))}
        </select>
        {hasActiveFilters && (
          <Button variant="ghost" onClick={onClearFilters} className="text-sm">
            <X size={14} className="mr-1" />
            Poništavanje filtera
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