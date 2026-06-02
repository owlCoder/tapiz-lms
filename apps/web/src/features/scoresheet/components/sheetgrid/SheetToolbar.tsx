// Toolbar inside the sheet grid with search, hide-columns, and import controls.
import { Search, X, Eye, UserPlus, Plus, Info, LockIcon, Intersect, ChevronDown, ChevronUp } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { useNamespace } from "../../../../i18n/useNamespace";

interface SheetToolbarProps {
  searchQuery: string;
  onSearchChange: (v: string) => void;
  savingCell: boolean;
  hiddenCount: number;
  isLocked: boolean;
  hasFilter: boolean;
  isFilterOpen: boolean;
  onUnhideAll: () => void;
  onToggleFilter: () => void;
  onImportStudents: () => void;
  onAddRow: () => void;
  onAddCol: () => void;
  onLockToggle: () => void;
}

export function SheetToolbar({
  searchQuery,
  onSearchChange,
  savingCell,
  hiddenCount,
  isLocked,
  hasFilter,
  isFilterOpen,
  onUnhideAll,
  onToggleFilter,
  onImportStudents,
  onAddRow,
  onAddCol,
  onLockToggle,
}: SheetToolbarProps) {
  const { t } = useNamespace("scoresheet");
  return (
    <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2 items-start sm:items-center">
      {}
      <div className="relative w-full sm:w-auto">
        <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={e => onSearchChange(e.target.value)}
          placeholder={t("toolbar.searchPlaceholder")}
          className="pl-8 pr-8 py-1.5 text-xs rounded-lg border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-primary-300 w-full sm:w-52"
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

      {}
      <div
        className="flex items-center gap-1.5 text-[11px] sm:text-xs  px-2 py-1 rounded-full shadow-md w-fit"
        title={t("toolbar.shiftEnterHint")}
      >
        <Info size={12} className="shrink-0" />
        <span className="sm:inline whitespace-nowrap">{t("toolbar.shiftEnterHint")}</span>
      </div>
      <div
        className="flex items-center gap-1.5 text-[11px] sm:text-xs px-2 py-1 rounded-full  shadow-md w-fit"
        title={t("toolbar.transferredPoints")}
      >
        <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0"
        />
        <span className="sm:inline whitespace-nowrap">{t("toolbar.transferredPoints")}</span>
      </div>
      {}
      <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
        {savingCell && (
          <span className="text-xs text-gray-400 flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-primary-500 animate-pulse shrink-0" />{t("toolbar.saving")}
          </span>
        )}
        {hiddenCount > 0 && (
          <button
            onClick={onUnhideAll}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-lg border border-amber-200 transition-all"
          >
            <Eye size={12} />{t("toolbar.unhideAll", { count: hiddenCount })}
          </button>
        )}
        {hasFilter && (
          <Button
            variant={isFilterOpen ? "muted-primary" : "outline-primary"}
            onClick={onToggleFilter}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-all"
          >
            <Intersect size={14} />{t("toolbar.filter")}
            {isFilterOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </Button>
        )}
        <Button
          variant="secondary"
          onClick={onImportStudents}
          disabled={isLocked}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-all"
        >
          <UserPlus size={14} />{t("toolbar.importStudents")}
        </Button>
        <Button
          variant={isLocked ? "warning" : "secondary"}
          onClick={onLockToggle}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-all"
        >
          <LockIcon size={14} />{isLocked ? t("unlock") : t("lock")}
        </Button>
        <button
          onClick={onAddRow}
          disabled={isLocked}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-lg border border-gray-200 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Plus size={14} />{t("toolbar.addRow")}
        </button>
        <button
          onClick={onAddCol}
          disabled={isLocked}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-lg border border-primary-200 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Plus size={14} />{t("toolbar.addCol")}
        </button>
      </div>
    </div>
  );
}
