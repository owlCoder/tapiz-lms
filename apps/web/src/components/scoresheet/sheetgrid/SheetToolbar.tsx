import { Search, X, Eye, UserPlus, Plus, Spinner } from "../../icons";
import { Button } from "../../ui/forms/Button";

interface SheetToolbarProps {
  searchQuery: string;
  onSearchChange: (v: string) => void;
  savingCell: boolean;
  hiddenCount: number;
  onUnhideAll: () => void;
  onImportStudents: () => void;
  onAddRow: () => void;
  onAddCol: () => void;
}

export function SheetToolbar({
  searchQuery,
  onSearchChange,
  savingCell,
  hiddenCount,
  onUnhideAll,
  onImportStudents,
  onAddRow,
  onAddCol,
}: SheetToolbarProps) {
  return (
    <div className="flex items-center gap-2 flex-wrap justify-between">
      {/* Search input */}
      <div className="relative">
        <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={e => onSearchChange(e.target.value)}
          placeholder="Pretraži tabelu..."
          className="pl-8 pr-8 py-1.5 text-xs rounded-lg border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-primary-300 w-52"
        />
        {searchQuery && (
          <button
            onClick={() => onSearchChange("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500"
          >
            <X size={12} />
          </button>
        )}
      </div>

      {/* Right side buttons */}
      <div className="flex items-center gap-2 flex-wrap">
        {savingCell && (
          <span className="text-xs text-gray-400 flex items-center gap-1">
            <Spinner size={12} />Čuvanje...
          </span>
        )}
        {hiddenCount > 0 && (
          <button
            onClick={onUnhideAll}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-lg border border-amber-200 transition-all"
          >
            <Eye size={12} />Prikaži sve ({hiddenCount})
          </button>
        )}
        <Button
          variant="secondary"
          onClick={onImportStudents}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-all"
        >
          <UserPlus size={12} />Uvezi studente
        </Button>
        <button
          onClick={onAddRow}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-lg border border-gray-200 transition-all"
        >
          <Plus size={12} />Red
        </button>
        <button
          onClick={onAddCol}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-lg border border-primary-200 transition-all"
        >
          <Plus size={12} />Kolona
        </button>
      </div>
    </div>
  );
}