// Toolbar inside the sheet grid with search, hide-columns, and import controls.
import { Button, ChevronDown, ChevronUp, Eye, Info, InlineStatus, Intersect, Lock, Plus, SearchInput, Surface, UserPlus } from "@tapizlabs/ui";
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
  onLockToggle,
}: SheetToolbarProps) {
  const { t } = useNamespace("scoresheet");
  return (
    <Surface padding="sm" className="flex flex-col items-start gap-2 sm:flex-row sm:flex-wrap sm:items-center">
      <SearchInput
        value={searchQuery}
        onChange={onSearchChange}
        placeholder={t("toolbar.searchPlaceholder")}
        clearTitle={t("toolbar.clearSearch")}
        wrapperClassName="w-full sm:w-56"
      />

      <div
        className="flex w-fit items-center gap-1.5 text-xs text-txt-3"
        title={t("toolbar.shiftEnterHint")}
      >
        <Info size={12} className="shrink-0" />
        <span className="sm:inline whitespace-nowrap">{t("toolbar.shiftEnterHint")}</span>
      </div>
      <InlineStatus tone="success" className="whitespace-nowrap">
        {t("toolbar.transferredPoints")}
      </InlineStatus>
      <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
        {savingCell && (
          <InlineStatus tone="info" pulse>{t("toolbar.saving")}</InlineStatus>
        )}
        {hiddenCount > 0 && (
          <Button
            variant="outline-success"
            size="sm"
            onClick={onUnhideAll}
            icon={<Eye size={12} />}
          >
            {t("toolbar.unhideAll", { count: hiddenCount })}
          </Button>
        )}
        {hasFilter && (
          <Button
            variant={isFilterOpen ? "muted-primary" : "outline-primary"}
            onClick={onToggleFilter}
            size="sm"
            icon={<Intersect size={14} />}
            iconRight={isFilterOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          >
            {t("toolbar.filter")}
          </Button>
        )}
        <Button
          variant="secondary"
          onClick={onImportStudents}
          disabled={isLocked}
          size="sm"
          icon={<UserPlus size={14} />}
        >
          {t("toolbar.importStudents")}
        </Button>
        <Button
          variant={isLocked ? "warning" : "secondary"}
          onClick={onLockToggle}
          size="sm"
          icon={<Lock size={14} />}
        >
          {isLocked ? t("unlock") : t("lock")}
        </Button>
        <Button
          variant="outline-primary"
          size="sm"
          onClick={onAddCol}
          disabled={isLocked}
          icon={<Plus size={14} />}
        >
          {t("toolbar.addCol")}
        </Button>
      </div>
    </Surface>
  );
}
