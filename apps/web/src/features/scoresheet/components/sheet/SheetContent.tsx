import { useNamespace } from '../../../../i18n/useNamespace';
import React, { useEffect, useMemo, useState } from "react";
import { SortConfig, sortRows } from "../../../../utils/scoreSheet";
import { Column } from "../../../../shared/models/Column";
import { SheetFull } from "../../../../shared/models/SheetFull";
import { BarChart, Intersect } from "@tapizlabs/ui";
import { SheetGrid } from "../sheetgrid/SheetGrid";
import { StatsPanel } from "../StatsPanel";
import { SidePanel } from "@tapizlabs/ui";
import type { FilterCondition, FilterLogic, SheetFilterState } from "../../hooks/useSheetFilter";
import { SheetFilterPanel } from "./SheetFilterPanel";
import type { SheetSummary } from "../../../../shared/models/SheetSummary";
import type { CellSaveState } from "../../hooks/useSpreadsheets";
import { ScoreSheetWorkspace } from "../workspace/ScoreSheetWorkspace";
import type { SheetWorkspaceActions } from "./SheetActionBar";

interface SheetLayoutProps {
  hiddenCount: number;
  sheets?: SheetSummary[];
  activeSheetId?: number | null;
  activeSheetSummary?: SheetSummary;
  contentLoading?: boolean;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onSave?: () => void;
  saveState?: CellSaveState;
  isFullscreen?: boolean;
  nativeFullscreenSupported?: boolean;
  fullscreenTransitionClassName?: string;
  onToggleFullscreen?: () => void;
  onSelectSheet?: (id: number) => void;
  onNewSheet?: () => void;
  /** Renames the active sheet; without it the sheet name is read-only (product tour demo). */
  onRenameSheet?: (name: string) => Promise<void> | void;
  actionBar?: SheetWorkspaceActions;
}

interface SheetColumnActions {
  onRenameCol: (id: number, name: string) => void;
  onDeleteCol: (id: number) => void;
  onToggleHide: (id: number, isHidden: boolean) => void;
  onEditCol: (col: Column) => void;
  onUnhideAll: () => void;
  onAddCol: () => void;
}

interface SheetRowActions {
  onCellSave: (rowId: number, colId: number, value: string) => void;
  onDeleteRow: (id: number) => void;
  onRowInfoSave: (rowId: number, studentName: string | null, indexNumber: string | null) => void;
}

interface SheetDragHandlers {
  dragOverColId: number | null;
  onDragStart: (colId: number) => void;
  onDragOver: (e: React.DragEvent, colId: number) => void;
  onDrop: (colId: number) => void;
}

interface SheetFilterControls {
  filterState: SheetFilterState;
  matchCount: number;
  matchingRows: SheetFull["rows"];
  onAdd: () => void;
  onRemove: (id: string) => void;
  onUpdate: (id: string, patch: Partial<FilterCondition>) => void;
  onSetLogic: (logic: FilterLogic) => void;
  onSetActive: (active: boolean) => void;
  onReset: () => void;
}

export interface SheetContentProps {
  sheet: SheetFull;
  visibleCols: Column[];
  filterCols: Column[];
  /** Compatibility for the interactive product-tour demo. Real sheets pass `layout.saveState`. */
  savingCell?: boolean;
  isLocked: boolean;
  layout: SheetLayoutProps;
  filter: SheetFilterControls;
  columnActions: SheetColumnActions;
  rowActions: SheetRowActions;
  dragHandlers: SheetDragHandlers;
  onLockToggle: () => void;
  deleteEnabled: boolean;
}

export function SheetContent({ sheet, visibleCols, filterCols, savingCell = false, isLocked, layout, filter, columnActions, rowActions, dragHandlers, onLockToggle, deleteEnabled }: SheetContentProps) {
  const { t } = useNamespace('scoresheet');
  const [searchQuery, setSearchQuery] = useState("");
  const [sortConfig, setSortConfig] = useState<SortConfig>({ colId: "indexNumber", dir: "asc" });
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isStatsOpen, setIsStatsOpen] = useState(false);
  const baseRows = filter.filterState.active ? filter.matchingRows : sheet.rows;
  const isReadOnly = isLocked || filter.filterState.active;

  const processedRows = useMemo(
    () => sortRows(baseRows, visibleCols, sortConfig, searchQuery),
    [baseRows, visibleCols, sortConfig, searchQuery],
  );

  const noop = () => {};
  const { canUndo = false, canRedo = false, onUndo, onRedo, onSave } = layout;
  const handleToggleFilter = () => setIsFilterOpen((open) => !open);
  const actionBar = layout.actionBar ?? {
    onExcelExport: noop,
    onPdfExport: noop,
    onBulkImport: noop,
    onImportStudents: noop,
    onCopyColumns: noop,
    onTransfer: noop,
    onHistory: noop,
    exportingExcel: false,
    exportingPdf: false,
    excelAvailable: true,
    pdfAvailable: true,
    bulkImportDisabled: false,
    importStudentsDisabled: false,
    copyColumnsDisabled: false,
    deleteEnabled,
    onToggleDeleteEnabled: noop,
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      const target = event.target as HTMLElement | null;
      const editingText = target?.matches("input, textarea, [contenteditable='true']") ?? false;
      const key = event.key.toLowerCase();

      if (key === "s") {
        event.preventDefault();
        onSave?.();
      } else if (!editingText && key === "z" && !event.shiftKey && canUndo) {
        event.preventDefault();
        onUndo?.();
      } else if (!editingText && ((key === "y") || (key === "z" && event.shiftKey)) && canRedo) {
        event.preventDefault();
        onRedo?.();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [canRedo, canUndo, onRedo, onSave, onUndo]);

  return (
    <>
      {filterCols.length > 0 && (
        <SidePanel
          isOpen={isFilterOpen}
          onClose={() => setIsFilterOpen(false)}
          title={t("filter.title")}
          subtitle={t("filter.subtitle")}
          width="md"
          icon={<Intersect size={18} className="text-txt-3" />}
          closeLabel={t("filter.reset")}
        >
          <SheetFilterPanel
            columns={filterCols}
            filterState={filter.filterState}
            matchCount={filter.matchCount}
            onAdd={filter.onAdd}
            onRemove={filter.onRemove}
            onUpdate={filter.onUpdate}
            onSetLogic={filter.onSetLogic}
            onSetActive={filter.onSetActive}
            onReset={filter.onReset}
          />
        </SidePanel>
      )}

      <ScoreSheetWorkspace
        sheetName={layout.activeSheetSummary?.name ?? sheet.name}
        academicYear={layout.activeSheetSummary?.academicYear ?? sheet.academicYear}
        sheets={layout.sheets ?? [sheet]}
        activeSheetId={layout.activeSheetId ?? sheet.id}
        saveState={layout.saveState ?? (savingCell ? "saving" : "idle")}
        isLocked={isLocked}
        filterActive={filter.filterState.active}
        fullscreenAvailable={Boolean(layout.onToggleFullscreen)}
        isFullscreen={layout.isFullscreen ?? false}
        nativeFullscreenSupported={layout.nativeFullscreenSupported ?? false}
        fullscreenTransitionClassName={layout.fullscreenTransitionClassName ?? ""}
        onToggleFullscreen={layout.onToggleFullscreen ?? noop}
        onSelectSheet={layout.onSelectSheet ?? noop}
        onNewSheet={layout.onNewSheet ?? noop}
        onRenameSheet={layout.onRenameSheet}
        contentLoading={layout.contentLoading ?? false}
        canUndo={layout.canUndo ?? false}
        canRedo={layout.canRedo ?? false}
        onUndo={layout.onUndo ?? noop}
        onRedo={layout.onRedo ?? noop}
        onSave={layout.onSave ?? noop}
        commands={{
          searchQuery,
          onSearchChange: setSearchQuery,
          hiddenCount: layout.hiddenCount,
          isLocked,
          isReadOnly,
          hasFilter: filterCols.length > 0,
          isFilterOpen,
          isStatsOpen,
          onUnhideAll: columnActions.onUnhideAll,
          onToggleFilter: handleToggleFilter,
          onAddCol: isReadOnly ? noop : columnActions.onAddCol,
          onLockToggle,
          onToggleStats: () => setIsStatsOpen((open) => !open),
          actionBar,
        }}
      >
        <SheetGrid
          sheet={sheet}
          visibleCols={visibleCols}
          hiddenCount={layout.hiddenCount}
          dragOverColId={dragHandlers.dragOverColId}
          onCellSave={isReadOnly ? noop : rowActions.onCellSave}
          onRenameCol={columnActions.onRenameCol}
          onDeleteCol={columnActions.onDeleteCol}
          onToggleHide={columnActions.onToggleHide}
          onEditCol={columnActions.onEditCol}
          onDragStart={dragHandlers.onDragStart}
          onDragOver={dragHandlers.onDragOver}
          onDrop={dragHandlers.onDrop}
          onDeleteRow={isReadOnly ? noop : rowActions.onDeleteRow}
          onRowInfoSave={isReadOnly ? () => {} : rowActions.onRowInfoSave}
          rows={processedRows}
          searchQuery={searchQuery}
          sortConfig={sortConfig}
          onSort={setSortConfig}
          isReadOnly={isReadOnly}
          deleteEnabled={deleteEnabled}
        />
      </ScoreSheetWorkspace>

      <SidePanel
        isOpen={isStatsOpen}
        onClose={() => setIsStatsOpen(false)}
        title={t("statsTab")}
        width="xl"
        icon={<BarChart size={18} className="text-txt-3" />}
      >
        <StatsPanel sheet={sheet} />
      </SidePanel>
    </>
  );
}
