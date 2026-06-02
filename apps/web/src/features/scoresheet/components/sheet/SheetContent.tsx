import { useNamespace } from '../../../../i18n/useNamespace';
import { useMemo, useRef, useState } from "react";
import { SortConfig, sortRows } from "../../../../utils/scoreSheet";
import { Column } from "../../../../shared/models/Column";
import { SheetFull } from "../../../../shared/models/SheetFull";
import { Table, BarChart } from "../../../../shared/components/icons";
import { SheetGrid } from "../sheetgrid/SheetGrid";
import { StatsPanel } from "../StatsPanel";
import { InfoBanner } from "../../../../shared/components/shared/InfoBanner";
import type { FilterCondition, FilterLogic, SheetFilterState } from "../../hooks/useSheetFilter";
import { SheetLockedBanner } from "./SheetLockedBanner";
import { SheetFilterPanel } from "./SheetFilterPanel";

interface SheetLayoutProps {
  activeTab: "grid" | "stats";
  onTabChange: (tab: "grid" | "stats") => void;
  hiddenCount: number;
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
  onImportStudents: () => void;
  onAddRow: () => void;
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
  numberCols: Column[];
  savingCell: boolean;
  isLocked: boolean;
  layout: SheetLayoutProps;
  filter: SheetFilterControls;
  columnActions: SheetColumnActions;
  rowActions: SheetRowActions;
  dragHandlers: SheetDragHandlers;
  onLockToggle: () => void;
}

export function SheetContent({ sheet, visibleCols, numberCols, savingCell, isLocked, layout, filter, columnActions, rowActions, dragHandlers, onLockToggle }: SheetContentProps) {
  const { t } = useNamespace('scoresheet');
  const [searchQuery, setSearchQuery] = useState("");
  const [sortConfig, setSortConfig] = useState<SortConfig>({ colId: "indexNumber", dir: "asc" });
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isFilterPanelMounted, setIsFilterPanelMounted] = useState(false);
  const [isFilterPanelClosing, setIsFilterPanelClosing] = useState(false);
  const filterCloseTimeoutRef = useRef<number | null>(null);
  const baseRows = filter.filterState.active ? filter.matchingRows : sheet.rows;
  const isReadOnly = isLocked || filter.filterState.active;

  const processedRows = useMemo(
    () => sortRows(baseRows, visibleCols, sortConfig, searchQuery),
    [baseRows, visibleCols, sortConfig, searchQuery],
  );

  const noop = () => {};
  const handleToggleFilter = () => {
    if (isFilterOpen) {
      setIsFilterOpen(false);
      setIsFilterPanelClosing(true);
      if (filterCloseTimeoutRef.current !== null) {
        window.clearTimeout(filterCloseTimeoutRef.current);
      }
      filterCloseTimeoutRef.current = window.setTimeout(() => {
        setIsFilterPanelMounted(false);
        setIsFilterPanelClosing(false);
        filterCloseTimeoutRef.current = null;
      }, 220);
      return;
    }

    if (filterCloseTimeoutRef.current !== null) {
      window.clearTimeout(filterCloseTimeoutRef.current);
      filterCloseTimeoutRef.current = null;
    }
    setIsFilterPanelMounted(true);
    setIsFilterPanelClosing(false);
    setIsFilterOpen(true);
  };

  return (
    <>
      {isLocked && <SheetLockedBanner />}
      {filter.filterState.active && <InfoBanner text={t("filter.activeModeBanner")} />}

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
          {(["grid", "stats"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => layout.onTabChange(tab)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                layout.activeTab === tab ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {tab === "grid" ? (
                <div className="flex"><Table className="mr-1" />{t("sheetTab")}</div>
              ) : (
                <div className="flex"><BarChart className="mr-1" />{t("statsTab")}</div>
              )}
            </button>
          ))}
        </div>
      </div>

      {layout.activeTab === "grid" && (
        <div className="space-y-4">
          {isFilterPanelMounted && numberCols.length > 0 && (
            <div style={{ animation: isFilterPanelClosing ? "var(--animate-fade-out)" : "var(--animate-fade-in-up)" }}>
              <SheetFilterPanel
                columns={numberCols}
                filterState={filter.filterState}
                matchCount={filter.matchCount}
                onAdd={filter.onAdd}
                onRemove={filter.onRemove}
                onUpdate={filter.onUpdate}
                onSetLogic={filter.onSetLogic}
                onSetActive={filter.onSetActive}
                onReset={filter.onReset}
              />
            </div>
          )}

          <SheetGrid
            sheet={sheet} visibleCols={visibleCols} hiddenCount={layout.hiddenCount} savingCell={savingCell}
            hasFilter={numberCols.length > 0}
            isFilterOpen={isFilterOpen}
            dragOverColId={dragHandlers.dragOverColId}
            onCellSave={isReadOnly ? noop : rowActions.onCellSave}
            onRenameCol={columnActions.onRenameCol}
            onDeleteCol={columnActions.onDeleteCol} onToggleHide={columnActions.onToggleHide}
            onEditCol={columnActions.onEditCol} onDragStart={dragHandlers.onDragStart}
            onDragOver={dragHandlers.onDragOver} onDrop={dragHandlers.onDrop}
            onDeleteRow={isReadOnly ? noop : rowActions.onDeleteRow}
            onUnhideAll={columnActions.onUnhideAll}
            onImportStudents={isReadOnly ? noop : rowActions.onImportStudents}
            onAddRow={isReadOnly ? noop : rowActions.onAddRow}
            onAddCol={isReadOnly ? noop : columnActions.onAddCol}
            rows={processedRows}
            searchQuery={searchQuery} onSearchChange={setSearchQuery}
            sortConfig={sortConfig} onSort={setSortConfig}
            isLocked={isLocked}
            isReadOnly={isReadOnly}
            onLockToggle={onLockToggle}
            onToggleFilter={handleToggleFilter}
          />
        </div>
      )}

      {layout.activeTab === "stats" && (
        <div style={{ animation: "var(--animate-fade-in-up)" }}>
          <StatsPanel sheet={sheet} />
        </div>
      )}
    </>
  );
}
