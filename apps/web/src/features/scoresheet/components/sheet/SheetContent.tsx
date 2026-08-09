import { useNamespace } from '../../../../i18n/useNamespace';
import React, { useMemo, useState } from "react";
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
import type { SheetActionBarProps } from "./SheetActionBar";

interface SheetLayoutProps {
  hiddenCount: number;
  sheets?: SheetSummary[];
  activeSheetId?: number | null;
  saveState?: CellSaveState;
  isFullscreen?: boolean;
  nativeFullscreenSupported?: boolean;
  onToggleFullscreen?: () => void;
  onSelectSheet?: (id: number) => void;
  onNewSheet?: () => void;
  actionBar?: SheetActionBarProps;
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

  return (
    <>
      {filterCols.length > 0 && (
        <SidePanel
          isOpen={isFilterOpen}
          onClose={() => setIsFilterOpen(false)}
          title={t("filter.title")}
          subtitle={t("filter.subtitle")}
          width="md"
          icon={<Intersect size={18} className="text-primary-300" />}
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
        sheetName={sheet.name}
        academicYear={sheet.academicYear}
        sheets={layout.sheets ?? [sheet]}
        activeSheetId={layout.activeSheetId ?? sheet.id}
        saveState={layout.saveState ?? (savingCell ? "saving" : "idle")}
        isLocked={isLocked}
        filterActive={filter.filterState.active}
        fullscreenAvailable={Boolean(layout.onToggleFullscreen)}
        isFullscreen={layout.isFullscreen ?? false}
        nativeFullscreenSupported={layout.nativeFullscreenSupported ?? false}
        onToggleFullscreen={layout.onToggleFullscreen ?? noop}
        onSelectSheet={layout.onSelectSheet ?? noop}
        onNewSheet={layout.onNewSheet ?? noop}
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
        icon={<BarChart size={18} className="text-primary-300" />}
      >
        <StatsPanel sheet={sheet} />
      </SidePanel>
    </>
  );
}
