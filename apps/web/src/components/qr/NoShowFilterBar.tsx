// Filter strip: zero/low/all pills with icons, search input, CSV export button.
import { Download, Alert, ChevronDown, Users } from "../icons";
import { Button } from "../ui/forms/Button";
import { SearchInput } from "../shared/SearchInput";
import type { NoShowFilter } from "../../models/attendance/QrNoShow";

// Inline SVG icons that match the app's icon style (lucide-style, strokeWidth 1.75)
function IconZero({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
    </svg>
  );
}

const FILTER_OPTIONS: { id: NoShowFilter; label: string; icon: React.ReactNode }[] = [
  { id: "zero", label: "Nula prisustva",  icon: <IconZero size={13} /> },
  { id: "low",  label: "Ispod 25%",       icon: <Alert size={13} /> },
  { id: "all",  label: "Svi studenti",    icon: <Users size={13} /> },
];

interface Props {
  filter: NoShowFilter;
  search: string;
  exporting: boolean;
  hasData: boolean;
  onFilterChange: (f: NoShowFilter) => void;
  onSearchChange: (s: string) => void;
  onExport: () => void;
}

export function NoShowFilterBar({
  filter, search, exporting, hasData,
  onFilterChange, onSearchChange, onExport,
}: Props) {
  return (
    <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
      {/* Filter tabs — same style as SubjectDetailPanel / AttendancesPage */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl overflow-x-auto">
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.id}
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
        ))}
      </div>

      <div className="flex gap-2 w-full sm:w-auto">
        <div className="flex-1 sm:w-56">
          <SearchInput
            value={search}
            onChange={onSearchChange}
            placeholder="Pretraga po imenu, indeksu..."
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
