import { useRef, useDeferredValue } from "react";
import { SheetToolbar } from "./SheetToolbar";
import { SheetTableHeader } from "./SheetTableHeader";
import { SheetVirtualRows } from "./SheetVirtualRows";
import { SheetGridFooter } from "./SheetGridFooter";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Column } from "../../../models/sheet/Column";
import { SheetFull } from "../../../models/sheet/SheetFull";
import { Table } from "../../icons";

const ROW_HEIGHT = 41;
const OVERSCAN = 10;

interface Props {
  sheet: SheetFull;
  visibleCols: Column[];
  hiddenCount: number;
  savingCell: boolean;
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
  onUnhideAll: () => void;
  onImportStudents: () => void;
  onAddRow: () => void;
  onAddCol: () => void;
  rows: SheetFull["rows"];
  searchQuery: string;
  onSearchChange: (v: string) => void;
  sortConfig: { colId: number | "studentName" | "indexNumber"; dir: "asc" | "desc" };
  onSort: (cfg: { colId: number | "studentName" | "indexNumber"; dir: "asc" | "desc" }) => void;
}

export function SheetGrid({
  sheet,
  rows,
  visibleCols,
  hiddenCount,
  savingCell,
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
  onUnhideAll,
  onImportStudents,
  onAddRow,
  onAddCol,
}: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const deferredSearch = useDeferredValue(searchQuery);
  const isFiltering = deferredSearch !== searchQuery;

  // eslint-disable-next-line react-hooks/incompatible-library
  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: OVERSCAN,
  });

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
        onUnhideAll={onUnhideAll}
        onImportStudents={onImportStudents}
        onAddRow={onAddRow}
        onAddCol={onAddCol}
      />

      <div className="card p-0 overflow-hidden" style={{ animation: "var(--animate-fade-in-up)" }}>
        {isEmpty ? (
          <div className="text-center text-gray-400 py-12">
            <Table size={36} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm mb-1">Prazna tabela</p>
            <p className="text-xs">Dodajte kolone i studente</p>
          </div>
        ) : (
          <div
            ref={scrollRef}
            className="overflow-auto"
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
                rows={rows}
                visibleCols={visibleCols}
                virtualizer={rowVirtualizer}
                onCellSave={onCellSave}
                onDeleteRow={onDeleteRow}
              />
            </table>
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