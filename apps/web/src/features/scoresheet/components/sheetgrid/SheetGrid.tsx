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
import { Table } from "@tapizlabs/ui";

const ROW_HEIGHT = 41;
const OVERSCAN = 10;
const SCROLL_STEP = 200;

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
  onCopyColumns: () => void;
  onLockToggle: () => void;
  onToggleFilter: () => void;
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
  onCopyColumns,
  onLockToggle,
  onToggleFilter,
}: Props) {
  "use no memo";
  const { t } = useTranslation("scoresheet");
  const scrollRef = useRef<HTMLDivElement>(null);
  const deferredSearch = useDeferredValue(searchQuery);
  const isFiltering = deferredSearch !== searchQuery;
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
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

  const updateScrollButtons = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 0);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    updateScrollButtons();
    el.addEventListener("scroll", updateScrollButtons);
    const ro = new ResizeObserver(updateScrollButtons);
    ro.observe(el);
    return () => { el.removeEventListener("scroll", updateScrollButtons); ro.disconnect(); };
  }, [updateScrollButtons]);

  const scrollLeft = () => {
    scrollRef.current?.scrollBy({ left: -SCROLL_STEP, behavior: "smooth" });
  };
  const scrollRight = () => {
    scrollRef.current?.scrollBy({ left: SCROLL_STEP, behavior: "smooth" });
  };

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
        onCopyColumns={onCopyColumns}
        onLockToggle={onLockToggle}
      />

      <div className="card p-0 overflow-hidden" style={{ animation: "var(--animate-fade-in-up)" }}>
        {isEmpty ? (
          <div className="text-center text-txt-3 py-12">
            <Table size={36} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm mb-1">{t("grid.emptyTitle")}</p>
            <p className="text-xs">{t("grid.emptyDesc")}</p>
          </div>
        ) : (
          <div className="relative">
            {}
            {canScrollLeft && (
              <button
                onClick={scrollLeft}
                className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-7 h-12 flex items-center justify-center bg-ink-100/90 hover:bg-primary-300/10 border border-border rounded-r-lg shadow-md text-txt-2 hover:text-primary-300 transition-all"
                title={t("grid.scrollLeft")}
                style={{ marginTop: -12 }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
            )}
            {}
            {canScrollRight && (
              <button
                onClick={scrollRight}
                className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-7 h-12 flex items-center justify-center bg-ink-100/90 hover:bg-primary-300/10 border border-border rounded-l-lg shadow-md text-txt-2 hover:text-primary-300 transition-all"
                title={t("grid.scrollRight")}
                style={{ marginTop: -12 }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            )}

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
      </div>
    </>
  );
}

