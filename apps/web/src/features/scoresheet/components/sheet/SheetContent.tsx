// Tabbed container switching between the grid view and statistics panel.
import { useState, useMemo } from "react";
import { SortConfig, sortRows } from "../../../../utils/scoreSheet";
import { Column } from "../../../../shared/models/Column";
import { SheetFull } from "../../../../shared/models/SheetFull";
import { Table, BarChart } from "../../../../shared/components/icons";
import { SheetGrid } from "../sheetgrid/SheetGrid";
import { StatsPanel } from "../StatsPanel";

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

export interface SheetContentProps {
  sheet: SheetFull;
  visibleCols: Column[];
  savingCell: boolean;
  layout: SheetLayoutProps;
  columnActions: SheetColumnActions;
  rowActions: SheetRowActions;
  dragHandlers: SheetDragHandlers;
}

export function SheetContent({
  sheet,
  visibleCols,
  savingCell,
  layout,
  columnActions,
  rowActions,
  dragHandlers,
}: SheetContentProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortConfig, setSortConfig] = useState<SortConfig>({
    colId: "indexNumber",
    dir: "asc",
  });

  const processedRows = useMemo(
    () => sortRows(sheet.rows, visibleCols, sortConfig, searchQuery),
    [sheet.rows, visibleCols, sortConfig, searchQuery],
  );

  return (
    <>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
          {(["grid", "stats"] as const).map((t) => (
            <button
              key={t}
              onClick={() => layout.onTabChange(t)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                layout.activeTab === t
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {t === "grid" ? (
                <div className="flex">
                  <Table className="mr-1" />
                  Tabela
                </div>
              ) : (
                <div className="flex">
                  <BarChart className="mr-1" />
                  Statistika
                </div>
              )}
            </button>
          ))}
        </div>
      </div>

      {layout.activeTab === "grid" && (
        <SheetGrid
          sheet={sheet}
          visibleCols={visibleCols}
          hiddenCount={layout.hiddenCount}
          savingCell={savingCell}
          dragOverColId={dragHandlers.dragOverColId}
          onCellSave={rowActions.onCellSave}
          onRenameCol={columnActions.onRenameCol}
          onDeleteCol={columnActions.onDeleteCol}
          onToggleHide={columnActions.onToggleHide}
          onEditCol={columnActions.onEditCol}
          onDragStart={dragHandlers.onDragStart}
          onDragOver={dragHandlers.onDragOver}
          onDrop={dragHandlers.onDrop}
          onDeleteRow={rowActions.onDeleteRow}
          onUnhideAll={columnActions.onUnhideAll}
          onImportStudents={rowActions.onImportStudents}
          onAddRow={rowActions.onAddRow}
          onAddCol={columnActions.onAddCol}
          rows={processedRows}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          sortConfig={sortConfig}
          onSort={setSortConfig}
        />
      )}

      {layout.activeTab === "stats" && (
        <div style={{ animation: "var(--animate-fade-in-up)" }}>
          <StatsPanel sheet={sheet} />
        </div>
      )}
    </>
  );
}
