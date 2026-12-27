// Virtualised scrollable grid rendering rows and columns of a score sheet.
import { useRef, useDeferredValue, useState, useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { SheetTableHeader } from "./SheetTableHeader";
import { SheetVirtualRows } from "./SheetVirtualRows";
import { CellNavDirection } from "../sheet/SheetCell";
import { SheetGridFooter } from "./SheetGridFooter";
import { SheetAverageRow } from "./SheetAverageRow";
import { FormulaBar } from "./FormulaBar";
import { columnLetter } from "./columnLetter";
import { columnStats } from "./columnStats";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Column } from "../../../../shared/models/Column";
import { SheetFull } from "../../../../shared/models/SheetFull";
import { EmptyState, Surface, Table } from "@tapizlabs/ui";

const ROW_HEIGHT = 30;
const OVERSCAN = 10;

interface Props {
  sheet: SheetFull;
  visibleCols: Column[];
  hiddenCount: number;
  isReadOnly?: boolean;
  dragOverColId: number | null;
  onCellSave: (rowId: number, colId: number, v: string) => void;
  onRenameCol: (id: number, name: string) => void;
  onDeleteCol: (id: number) => void;
  onToggleHide: (id: number, v: boolean) => void;
  onEditCol: (col: Column) => void;
  onDragStart: (id: number) => void;
  onDragOver: (e: React.DragEvent, id: number) => void;
  onDrop: (id: number) => void;
  onDeleteRow: (id: number) => void;
  onRowInfoSave: (rowId: number, studentName: string | null, indexNumber: string | null) => void;
  deleteEnabled: boolean;
  rows: SheetFull["rows"];
  searchQuery: string;
  sortConfig: { colId: number | "studentName" | "indexNumber"; dir: "asc" | "desc" };
  onSort: (cfg: { colId: number | "studentName" | "indexNumber"; dir: "asc" | "desc" }) => void;
}

export function SheetGrid({  sheet,
  rows,
  visibleCols,
  hiddenCount,
  isReadOnly = false,
  searchQuery,
  sortConfig,
  onSort,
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
  onRowInfoSave,
  deleteEnabled,
}: Props) {
  "use no memo";
  const { t } = useTranslation("scoresheet");
  const scrollRef = useRef<HTMLDivElement>(null);
  const deferredSearch = useDeferredValue(searchQuery);
  const isFiltering = deferredSearch !== searchQuery;
  const [editCell, setEditCell] = useState<{ rowId: number; colId: number } | null>(null);
  const [selectedCell, setSelectedCell] = useState<{ rowId: number; colId: number } | null>(null);
  // Keep a spreadsheet-style sort snapshot after editing starts. Moving a changed
  // row immediately makes the user lose both the row and keyboard context. The
  // current sort is applied again only when sorting is explicitly changed.
  const [frozenOrder, setFrozenOrder] = useState<number[] | null>(null);

  const displayRows = useMemo(() => {
    if (!frozenOrder) return rows;
    const byId = new Map(rows.map(r => [r.id, r]));
    const ordered: typeof rows = [];
    for (const id of frozenOrder) {
      const row = byId.get(id);
      if (row) { ordered.push(row); byId.delete(id); }
    }
    // Rows added during the edit session go to the end.
    for (const row of rows) if (byId.has(row.id)) ordered.push(row);
    return ordered;
  }, [rows, frozenOrder]);

  // eslint-disable-next-line react-hooks/incompatible-library
  const rowVirtualizer = useVirtualizer({
    count: displayRows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: OVERSCAN,
  });

  const startEditCell = useCallback((rowId: number, colId: number) => {
    setFrozenOrder(prev => prev ?? displayRows.map(r => r.id));
    setSelectedCell({ rowId, colId });
    setEditCell({ rowId, colId });
  }, [displayRows]);

  // Clears edit state only if this cell still owns it (a navigation may have already moved it elsewhere).
  const stopEditCell = useCallback((rowId: number, colId: number) => {
    setEditCell(prev => (prev && prev.rowId === rowId && prev.colId === colId ? null : prev));
  }, []);

  const navigateCell = useCallback((rowId: number, colId: number, dir: CellNavDirection) => {
    const rowIdx = displayRows.findIndex(r => r.id === rowId);
    const colIdx = visibleCols.findIndex(c => c.id === colId);
    if (rowIdx === -1 || colIdx === -1) { setEditCell(null); return; }

    const isEditable = (c: Column) => c.type !== "formula";
    let nextRowIdx = rowIdx;
    let nextColIdx = colIdx;

    if (dir === "down" || dir === "up") {
      nextRowIdx = dir === "down" ? rowIdx + 1 : rowIdx - 1;
    } else {
      const step = dir === "right" ? 1 : -1;
      nextColIdx += step;
      while (nextColIdx >= 0 && nextColIdx < visibleCols.length && !isEditable(visibleCols[nextColIdx])) {
        nextColIdx += step;
      }
      // Past either edge: wrap to the first/last editable column of the adjacent row.
      if (nextColIdx >= visibleCols.length) {
        nextRowIdx = rowIdx + 1;
        nextColIdx = visibleCols.findIndex(isEditable);
      } else if (nextColIdx < 0) {
        nextRowIdx = rowIdx - 1;
        nextColIdx = visibleCols.length - 1;
        while (nextColIdx >= 0 && !isEditable(visibleCols[nextColIdx])) nextColIdx--;
      }
    }

    if (nextRowIdx < 0 || nextRowIdx >= displayRows.length || nextColIdx < 0) {
      setEditCell(null);
      return;
    }
    const nextCell = { rowId: displayRows[nextRowIdx].id, colId: visibleCols[nextColIdx].id };
    setSelectedCell(nextCell);
    setEditCell(nextCell);
    rowVirtualizer.scrollToIndex(nextRowIdx);
  }, [displayRows, visibleCols, rowVirtualizer]);

  // Arrows move the selection while nothing is being typed, as in any spreadsheet.
  const moveSelection = (event: React.KeyboardEvent) => {
    const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[event.key];
    if (!step || editCell || !selectedCell || (event.target as HTMLElement).tagName !== "TD") return;
    event.preventDefault();
    const rowIdx = displayRows.findIndex((r) => r.id === selectedCell.rowId) + step[0];
    const colIdx = visibleCols.findIndex((c) => c.id === selectedCell.colId) + step[1];
    if (rowIdx < 0 || rowIdx >= displayRows.length || colIdx < 0 || colIdx >= visibleCols.length) return;
    const next = { rowId: displayRows[rowIdx].id, colId: visibleCols[colIdx].id };
    setSelectedCell(next);
    rowVirtualizer.scrollToIndex(rowIdx);
    requestAnimationFrame(() => scrollRef.current?.querySelector<HTMLElement>("td[data-selected='true']")?.focus());
  };

  const selectedRowIdx = selectedCell ? displayRows.findIndex((r) => r.id === selectedCell.rowId) : -1;
  const selectedColIdx = selectedCell ? visibleCols.findIndex((c) => c.id === selectedCell.colId) : -1;
  const selectedRow = displayRows[selectedRowIdx];
  const selectedCol = visibleCols[selectedColIdx];
  const hasSelection = Boolean(selectedRow && selectedCol);
  // Row 1 holds the column names and A and B hold the student, as in the exported file.
  const address = hasSelection ? `${columnLetter(selectedColIdx + 2)}${selectedRowIdx + 2}` : "";
  const selectedStats = selectedCol && selectedCol.type !== "text" ? columnStats(selectedCol, displayRows) : null;

  const handleSort = (colId: typeof sortConfig.colId) => {
    setFrozenOrder(null);
    onSort({
      colId,
      dir: sortConfig.colId === colId && sortConfig.dir === "asc" ? "desc" : "asc",
    });
  };

  const isEmpty = sheet.rows.length === 0 && sheet.columns.length === 0;

  return (
      <Surface padding="none" className="scoresheet-grid-surface flex min-h-0 flex-1 flex-col overflow-hidden rounded-none border-0" >
        {isEmpty ? (
          <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto">
            <EmptyState glyph="grades"
              size="compact"
              icon={<Table size={20} />}
              title={t("grid.emptyTitle")}
              description={t("grid.emptyDesc")}
            />
          </div>
        ) : (
          <>
          <FormulaBar
            address={address}
            context={hasSelection ? `${selectedRow.studentName ?? "-"} · ${selectedCol.name}` : ""}
            value={hasSelection ? (selectedCol.type === "formula" && selectedCol.formula ? `=${selectedCol.formula}  →  ${selectedRow.computedCells[selectedCol.id] ?? ""}` : selectedRow.computedCells[selectedCol.id] ?? "") : ""}
            editable={hasSelection && !isReadOnly && !editCell && selectedCol.type !== "formula"}
            numeric={selectedCol?.type === "number"}
            onCommit={(value) => { if (selectedCell) onCellSave(selectedCell.rowId, selectedCell.colId, value); }}
          />
          <div className="relative flex min-h-0 flex-1">
            <div
              ref={scrollRef}
              onKeyDown={moveSelection}
              data-sheet-grid-scroll="true"
              data-help="table"
              className="sheet-scroll min-h-0 flex-1 overflow-auto"
              style={{ opacity: isFiltering ? 0.6 : 1, transition: "opacity 150ms ease" }}
            >
              <table data-density-fixed
                data-table-skin="custom" className="scoresheet-grid w-full border-collapse text-sm" style={{ minWidth: Math.max(640, 352 + visibleCols.length * 140) }}>
                <SheetTableHeader
                  visibleCols={visibleCols}
                  dragOverColId={dragOverColId}
                  sortConfig={sortConfig}
                  onSort={handleSort}
                  onRenameCol={onRenameCol}
                  onDeleteCol={onDeleteCol}
                  onToggleHide={onToggleHide}
                  onEditCol={onEditCol}
                  onDragStart={onDragStart}
                  onDragOver={onDragOver}
                  onDrop={onDrop}
                  deleteEnabled={deleteEnabled}
                  selectedColId={selectedCell?.colId ?? null}
                />
                <SheetVirtualRows
                  rows={displayRows}
                  visibleCols={visibleCols}
                  virtualizer={rowVirtualizer}
                  isReadOnly={isReadOnly}
                  editCell={editCell}
                  selectedCell={selectedCell}
                  onCellSave={onCellSave}
                  onStartEditCell={startEditCell}
                  onSelectCell={(rowId, colId) => setSelectedCell({ rowId, colId })}
                  onStopEditCell={stopEditCell}
                  onNavigateCell={navigateCell}
                  onDeleteRow={onDeleteRow}
                  onRowInfoSave={onRowInfoSave}
                  deleteEnabled={deleteEnabled}
                />
                <SheetAverageRow rows={displayRows} visibleCols={visibleCols} deleteEnabled={deleteEnabled} />
              </table>
            </div>
          </div>
          </>
        )}
        <SheetGridFooter
          visibleRowsCount={rows.length}
          totalRowsCount={sheet.rows.length}
          visibleColsCount={visibleCols.length}
          hiddenCount={hiddenCount}
          column={selectedStats?.average != null ? { average: selectedStats.average, count: selectedStats.filled, sum: selectedStats.average * selectedStats.filled } : null}
        />
      </Surface>
  );
}
