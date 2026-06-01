import { useMemo, useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp } from "../../icons";
import { DataTableRow } from "./DataTableRow";
import type { Column, ColumnAlign, SortDirection, SortState } from "./types";

const ALIGN_CLASS: Record<ColumnAlign, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

export interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  /** Stable unique key per row. */
  rowKey: (row: T) => string;
  isLoading?: boolean;
  /** Rendered (inside a full-width row) when there is no data. */
  emptyState?: ReactNode;
  onRowClick?: (row: T) => void;
  /** Number of skeleton rows shown while loading. Defaults to 8. */
  loadingRows?: number;
}

function compareValues(
  a: ReturnType<NonNullable<Column<unknown>["sortAccessor"]>>,
  b: ReturnType<NonNullable<Column<unknown>["sortAccessor"]>>,
): number {
  if (a == null && b == null) return 0;
  if (a == null) return -1;
  if (b == null) return 1;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (typeof a === "boolean" && typeof b === "boolean") return Number(a) - Number(b);
  return String(a).localeCompare(String(b));
}

function ariaSort(active: boolean, direction: SortDirection): "ascending" | "descending" | "none" {
  if (!active) return "none";
  return direction === "asc" ? "ascending" : "descending";
}

/**
 * Generic, accessible, client-sortable table.
 *
 * - Pass already-translated `ReactNode`s for headers and `emptyState`; the
 *   component never hardcodes user-facing strings (full i18n compatibility).
 * - Sorting toggles asc/desc on sortable columns and is purely client-side.
 * - Rows are memoized and the sorted view is memoized via `useMemo`.
 */
export function DataTable<T>({
  data,
  columns,
  rowKey,
  isLoading = false,
  emptyState,
  onRowClick,
  loadingRows = 8,
}: DataTableProps<T>) {
  const [sort, setSort] = useState<SortState | null>(null);

  const sortedData = useMemo(() => {
    if (!sort) return data;
    const column = columns.find((c) => c.id === sort.columnId);
    if (!column?.sortAccessor) return data;
    const accessor = column.sortAccessor;
    const factor = sort.direction === "asc" ? 1 : -1;
    return [...data].sort((a, b) => compareValues(accessor(a), accessor(b)) * factor);
  }, [data, columns, sort]);

  const toggleSort = (columnId: string) => {
    setSort((prev) => {
      if (prev?.columnId !== columnId) return { columnId, direction: "asc" };
      return { columnId, direction: prev.direction === "asc" ? "desc" : "asc" };
    });
  };

  const colCount = columns.length;

  return (
    <div className="border border-border overflow-x-auto">
      <table className="w-full text-sm table-collapse">
        <thead>
          <tr className="border-b border-border bg-ink-300">
            {columns.map((column) => {
              const active = sort?.columnId === column.id;
              const direction = sort?.direction ?? "asc";
              const alignClass = ALIGN_CLASS[column.align ?? "left"];
              const baseClass = `px-3 py-2.5 ${alignClass} font-mono text-[9px] tracking-[.12em] text-txt-4 font-semibold whitespace-nowrap`;

              if (!column.sortable || !column.sortAccessor) {
                return (
                  <th key={column.id} scope="col" className={baseClass}>
                    {column.header}
                  </th>
                );
              }

              return (
                <th
                  key={column.id}
                  scope="col"
                  aria-sort={ariaSort(active, direction)}
                  className={baseClass}
                >
                  <button
                    type="button"
                    onClick={() => toggleSort(column.id)}
                    className={`inline-flex items-center gap-1 select-none transition-colors hover:text-txt-1 ${
                      active ? "text-txt-1" : ""
                    }`}
                  >
                    {column.header}
                    {active &&
                      (direction === "asc" ? <ChevronUp size={12} /> : <ChevronDown size={12} />)}
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            Array.from({ length: loadingRows }).map((_, rowIndex) => (
              <tr key={rowIndex} className="border-b border-border">
                {columns.map((column) => (
                  <td key={column.id} className="px-3 py-2">
                    <div className="h-4 bg-ink-300 rounded animate-pulse w-24" />
                  </td>
                ))}
              </tr>
            ))
          ) : sortedData.length === 0 ? (
            <tr>
              <td colSpan={colCount} className="px-4 py-10 text-center text-txt-4 text-sm font-mono">
                {emptyState}
              </td>
            </tr>
          ) : (
            sortedData.map((row) => (
              <DataTableRow
                key={rowKey(row)}
                row={row}
                columns={columns}
                onRowClick={onRowClick}
              />
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
