// Virtualised scrollable grid rendering rows and columns of a score sheet.
import { useRef, useDeferredValue, useState, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { SheetToolbar } from "./SheetToolbar";
import { SheetTableHeader } from "./SheetTableHeader";
import { SheetVirtualRows } from "./SheetVirtualRows";
import { SheetGridFooter } from "./SheetGridFooter";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Column } from "../../../../shared/models/Column";
import { SheetFull } from "../../../../shared/models/SheetFull";
import { Table } from "../../../../shared/components/icons";
import { StudentProgressModal } from "../StudentProgressModal";

const ROW_HEIGHT = 41;
const OVERSCAN = 10;
const SCROLL_STEP = 200;

interface Props {
  sheet: SheetFull;
  visibleCols: Column[];
  hiddenCount: number;
  savingCell: boolean;
  isLocked: boolean;
  subjectId: number;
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
  onLockToggle: () => void;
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
  subjectId,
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
  onLockToggle,
}: Props) {
  "use no memo";
  const { t } = useTranslation("scoresheet");
  const scrollRef = useRef<HTMLDivElement>(null);
  const deferredSearch = useDeferredValue(searchQuery);
  const isFiltering = deferredSearch !== searchQuery;
  const [progressStudent, setProgressStudent] = useState<{ id: number; name: string } | null>(null);

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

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
      {progressStudent && (
        <StudentProgressModal
          subjectId={subjectId}
          studentId={progressStudent.id}
          studentName={progressStudent.name}
          onClose={() => setProgressStudent(null)}
        />
      )}
      <SheetToolbar
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        savingCell={savingCell}
        hiddenCount={hiddenCount}
        isLocked={isLocked}
        onUnhideAll={onUnhideAll}
        onImportStudents={onImportStudents}
        onAddRow={onAddRow}
        onAddCol={onAddCol}
        onLockToggle={onLockToggle}
      />

      <div className="card p-0 overflow-hidden" style={{ animation: "var(--animate-fade-in-up)" }}>
        {isEmpty ? (
          <div className="text-center text-gray-400 py-12">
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
                className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-7 h-12 flex items-center justify-center bg-white/90 hover:bg-primary-50 border border-gray-200 rounded-r-lg shadow-md text-gray-500 hover:text-primary-600 transition-all"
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
                className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-7 h-12 flex items-center justify-center bg-white/90 hover:bg-primary-50 border border-gray-200 rounded-l-lg shadow-md text-gray-500 hover:text-primary-600 transition-all"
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
                  onStudentClick={(id, name) => setProgressStudent({ id, name })}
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
