// Toolbar inside the sheet grid with search, hide-columns, and quick actions.
import type { ReactNode } from "react";
import { Button, Eye, Funnel, InlineStatus, Lock, Plus, SearchInput, Surface } from "@tapizlabs/ui";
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
  onAddCol: () => void;
  onLockToggle: () => void;
  statsSlot?: ReactNode;
  advancedSlot?: ReactNode;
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
  onAddCol,
  onLockToggle,
  statsSlot,
  advancedSlot,
}: SheetToolbarProps) {
  const { t } = useNamespace("scoresheet");
  return (
    <Surface radius="xl" padding="sm" className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
      <SearchInput
        value={searchQuery}
        onChange={onSearchChange}
        placeholder={t("toolbar.searchPlaceholder")}
        clearTitle={t("toolbar.clearSearch")}
        wrapperClassName="w-full sm:w-64"
      />

      <div className="flex w-full flex-wrap items-center gap-2 sm:ml-auto sm:w-auto">
        {savingCell && (
          <InlineStatus tone="info" pulse className="whitespace-nowrap">{t("toolbar.saving")}</InlineStatus>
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
            variant={isFilterOpen ? "primary" : "outline-primary"}
            onClick={onToggleFilter}
            size="sm"
            iconOnly
            icon={<Funnel size={14} />}
            title={t("toolbar.filter")}
          />
        )}
        {statsSlot}
        {advancedSlot}
        <Button
          variant={isLocked ? "outline-danger" : "outline-success"}
          onClick={onLockToggle}
          size="sm"
          iconOnly
          icon={<Lock size={14} />}
          title={isLocked ? t("unlock") : t("lock")}
        />
        <Button
          variant="outline-primary"
          size="sm"
          onClick={onAddCol}
          disabled={isLocked}
          iconOnly
          icon={<Plus size={14} />}
          title={t("toolbar.addCol")}
        />
      </div>
    </Surface>
  );
}
