// Virtualised scrollable grid rendering rows and columns of a score sheet.
import { useRef, useDeferredValue, useState, useEffect, useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { SheetToolbar } from "./SheetToolbar";
import { SheetTableHeader } from "./SheetTableHeader";
import { SheetVirtualRows } from "./SheetVirtualRows";
import { CellNavDirection } from "../sheet/SheetCell";
import { SheetGridFooter } from "./SheetGridFooter";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Column } from "../../../../shared/models/Column";
import { SheetFull } from "../../../../shared/models/SheetFull";
import { Surface, Table } from "@tapizlabs/ui";

const ROW_HEIGHT = 41;
const OVERSCAN = 10;

interface Props {
  sheet: SheetFull;
  visibleCols: Column[];
  hiddenCount: number;
  savingCell: boolean;
  isLocked: boolean;
  isReadOnly?: boolean;
  hasFilter: boolean;
  isFilterOpen: boolean;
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
  onUnhideAll: () => void;
  onImportStudents: () => void;
  onAddCol: () => void;
  onLockToggle: () => void;
  onToggleFilter: () => void;
  deleteEnabled: boolean;
  rows: SheetFull["rows"];
  searchQuery: string;
  onSearchChange: (v: string) => void;
  sortConfig: { colId: number | "studentName" | "indexNumber"; dir: "asc" | "desc" };
  onSort: (cfg: { colId: number | "studentName" | "indexNumber"; dir: "asc" | "desc" }) => void;
}

export function SheetGrid({  sheet,
  rows,
  visibleCols,
  hiddenCount,
  savingCell,
  isLocked,
  isReadOnly = false,
  hasFilter,
  isFilterOpen,
  searchQuery,
  onSearchChange,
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
  onUnhideAll,
  onImportStudents,
  onAddCol,
  onLockToggle,
  onToggleFilter,
  deleteEnabled,
}: Props) {
  "use no memo";
  const { t } = useTranslation("scoresheet");
  const scrollRef = useRef<HTMLDivElement>(null);
  const deferredSearch = useDeferredValue(searchQuery);
  const isFiltering = deferredSearch !== searchQuery;
  const [editCell, setEditCell] = useState<{ rowId: number; colId: number } | null>(null);
  // Row order snapshot taken when an edit session starts, so saving a value doesn't
  // re-sort the table mid-entry and Enter/Tab keep walking the order the user sees.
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
    setEditCell({ rowId, colId });
  }, [displayRows]);

  // Edit session over → let the live sort order apply again.
  useEffect(() => {
    if (!editCell) setFrozenOrder(null);
  }, [editCell]);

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
    setEditCell({ rowId: displayRows[nextRowIdx].id, colId: visibleCols[nextColIdx].id });
    rowVirtualizer.scrollToIndex(nextRowIdx);
  }, [displayRows, visibleCols, rowVirtualizer]);

  const handleSort = (colId: typeof sortConfig.colId) => {
    onSort({
      colId,
      dir: sortConfig.colId === colId && sortConfig.dir === "asc" ? "desc" : "asc",
    });
  };

  const isEmpty = sheet.rows.length === 0 && sheet.columns.length === 0;

  return (
    <>
      <SheetToolbar
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        savingCell={savingCell}
        hiddenCount={hiddenCount}
        isLocked={isLocked}
        hasFilter={hasFilter}
        isFilterOpen={isFilterOpen}
        onUnhideAll={onUnhideAll}
        onToggleFilter={onToggleFilter}
        onImportStudents={onImportStudents}
        onAddCol={onAddCol}
        onLockToggle={onLockToggle}
      />

      <Surface padding="none" className="overflow-hidden" style={{ animation: "var(--animate-fade-in-up)" }}>
        {isEmpty ? (
          <div className="px-6 py-14 text-center text-txt-3">
            <span className="mx-auto mb-3 grid size-12 place-items-center rounded-2xl border border-primary-300/20 bg-primary-300/9 text-primary-300"><Table size={20} /></span>
            <p className="mb-1 font-display text-base font-bold text-txt-1">{t("grid.emptyTitle")}</p>
            <p className="text-[13px]">{t("grid.emptyDesc")}</p>
          </div>
        ) : (
          <div className="relative">
            <div
              ref={scrollRef}
              className="overflow-auto sheet-scroll"
              style={{ maxHeight: "70vh", opacity: isFiltering ? 0.6 : 1, transition: "opacity 150ms ease" }}
            >
              <table className="w-full text-sm border-collapse" style={{ minWidth: Math.max(600, 200 + visibleCols.length * 140) }}>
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
                />
                <SheetVirtualRows
                  rows={displayRows}
                  visibleCols={visibleCols}
                  virtualizer={rowVirtualizer}
                  isReadOnly={isReadOnly}
                  editCell={editCell}
                  onCellSave={onCellSave}
                  onStartEditCell={startEditCell}
                  onStopEditCell={stopEditCell}
                  onNavigateCell={navigateCell}
                  onDeleteRow={onDeleteRow}
                  onRowInfoSave={onRowInfoSave}
                  deleteEnabled={deleteEnabled}
                />
              </table>
            </div>
          </div>
        )}
        <SheetGridFooter
          visibleRowsCount={rows.length}
          totalRowsCount={sheet.rows.length}
          visibleColsCount={visibleCols.length}
          hiddenCount={hiddenCount}
        />
      </Surface>
    </>
  );
}
