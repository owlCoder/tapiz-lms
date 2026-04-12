import { useState, useMemo } from "react";
import { SortConfig, sortRows } from "../../../helpers/scoreSheetHelpers";
import { Column } from "../../../models/sheet/Column";
import { SheetFull } from "../../../models/sheet/SheetFull";
import { Table, BarChart } from "../../icons";
import { SheetGrid } from "../sheetgrid/SheetGrid";
import { StatsPanel } from "../StatsPanel";

interface SheetContentProps {
  activeTab: "grid" | "stats";
  onTabChange: (tab: "grid" | "stats") => void;
  sheet: SheetFull;
  visibleCols: Column[];
  hiddenCount: number;
  savingCell: boolean;
  dragOverColId: number | null;
  onCellSave: (rowId: number, colId: number, value: string) => void;
  onRenameCol: (id: number, name: string) => void;
  onDeleteCol: (id: number) => void;
  onToggleHide: (id: number, isHidden: boolean) => void;
  onEditCol: (col: Column) => void;
  onDragStart: (colId: number) => void;
  onDragOver: (e: React.DragEvent, colId: number) => void;
  onDrop: (colId: number) => void;
  onDeleteRow: (id: number) => void;
  onUnhideAll: () => void;
  onImportStudents: () => void;
  onAddRow: () => void;
  onAddCol: () => void;
}

export function SheetContent({
  activeTab,
  onTabChange,
  sheet,
  visibleCols,
  hiddenCount,
  savingCell,
  dragOverColId,
  onCellSave,
  onRenameCol,
  onDeleteCol,
  onToggleHide,
  onEditCol,
  onDragStart,
  onDragOver,
  onDrop,
  onDeleteRow,
  onUnhideAll,
  onImportStudents,
  onAddRow,
  onAddCol,
}: SheetContentProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortConfig, setSortConfig] = useState<SortConfig>({
    colId: "indexNumber",
    dir: "asc",
  });

  const processedRows = useMemo(
    () => sortRows(sheet.rows, visibleCols, sortConfig, searchQuery),
    [sheet.rows, visibleCols, sortConfig, searchQuery]
  );

  return (
    <>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
          {(["grid", "stats"] as const).map((t) => (
            <button
              key={t}
              onClick={() => onTabChange(t)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                activeTab === t
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {t === "grid" ? (
                <div className="flex">
                  <Table className="mr-1" />Tabela
                </div>
              ) : (
                <div className="flex">
                  <BarChart className="mr-1" />Statistika
                </div>
              )}
            </button>
          ))}
        </div>
      </div>

      {activeTab === "grid" && (
        <SheetGrid
          sheet={sheet}
          visibleCols={visibleCols}
          hiddenCount={hiddenCount}
          savingCell={savingCell}
          dragOverColId={dragOverColId}
          onCellSave={onCellSave}
          onRenameCol={onRenameCol}
          onDeleteCol={onDeleteCol}
          onToggleHide={onToggleHide}
          onEditCol={onEditCol}
          onDragStart={onDragStart}
          onDragOver={onDragOver}
          onDrop={onDrop}
          onDeleteRow={onDeleteRow}
          onUnhideAll={onUnhideAll}
          onImportStudents={onImportStudents}
          onAddRow={onAddRow}
          onAddCol={onAddCol}
          rows={processedRows}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          sortConfig={sortConfig}
          onSort={setSortConfig}
        />
      )}
      {activeTab === "stats" && (
        <div style={{ animation: "var(--animate-fade-in-up)" }}>
          <StatsPanel sheet={sheet} />
        </div>
      )}
    </>
  );
}