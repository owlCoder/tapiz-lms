// Toolbar inside the sheet grid with search, hide-columns, and import controls.
import { Search, X, Eye, UserPlus, Plus, Info, Lock, Intersect, ChevronDown, ChevronUp, Copy } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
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
  onAddCol: () => void;
  onCopyColumns: () => void;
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
  onAddCol,
  onCopyColumns,
  onLockToggle,
}: SheetToolbarProps) {
  const { t } = useNamespace("scoresheet");
  return (
    <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2 items-start sm:items-center">
      {}
      <div className="relative w-full sm:w-auto">
        <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-txt-3 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={e => onSearchChange(e.target.value)}
          placeholder={t("toolbar.searchPlaceholder")}
          className="pl-8 pr-8 py-1.5 text-xs rounded-lg border border-border bg-ink-100 focus:outline-none focus:ring-2 focus:ring-primary-300 w-full sm:w-52"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            title={t("toolbar.clearSearch")}
            aria-label={t("toolbar.clearSearch")}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-txt-3 hover:text-txt-2"
          >
            <X size={12} />
          </button>
        )}
      </div>

      {}
      <div
        className="flex items-center gap-1.5 text-[11px] sm:text-xs bg-ink-100 px-2 py-1 rounded-full shadow-md w-fit"
        title={t("toolbar.shiftEnterHint")}
      >
        <Info size={12} className="shrink-0" />
        <span className="sm:inline whitespace-nowrap">{t("toolbar.shiftEnterHint")}</span>
      </div>
      <div
        className="flex items-center gap-1.5 text-[11px] sm:text-xs px-2 py-1 rounded-full bg-ink-100 shadow-md w-fit"
        title={t("toolbar.transferredPoints")}
      >
        <span className="w-2 h-2 rounded-full bg-signal-400 shrink-0"
        />
        <span className="sm:inline whitespace-nowrap">{t("toolbar.transferredPoints")}</span>
      </div>
      {}
      <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
        {savingCell && (
          <span className="text-xs text-txt-3 flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-primary-500 animate-pulse shrink-0" />{t("toolbar.saving")}
          </span>
        )}
        {hiddenCount > 0 && (
          <button
            onClick={onUnhideAll}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-signal-500 bg-signal-400/10 hover:bg-signal-400/20 rounded-lg border border-signal-400/25 transition-all"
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
          variant="secondary"
          onClick={onCopyColumns}
          disabled={isLocked}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-all"
        >
          <Copy size={14} />{t("toolbar.copyColumns")}
        </Button>
        <Button
          variant={isLocked ? "warning" : "secondary"}
          onClick={onLockToggle}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-all"
        >
          <Lock size={14} />{isLocked ? t("unlock") : t("lock")}
        </Button>
        <button
          onClick={onAddCol}
          disabled={isLocked}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-primary-300 bg-tint-lavender hover:bg-primary-300/15 rounded-lg border border-primary-300/25 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Plus size={14} />{t("toolbar.addCol")}
        </button>
      </div>
    </div>
  );
}

