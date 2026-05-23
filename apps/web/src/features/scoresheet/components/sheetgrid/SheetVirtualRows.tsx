// Renders only the visible subset of sheet rows for performance.
import { Virtualizer } from "@tanstack/react-virtual";
import { Column } from "../../../../shared/models/Column";
import { SheetRow } from "../../../../shared/models/SheetRow";
import { Cell } from "../sheet/SheetCell";
import { X } from "../../../../shared/components/icons";

interface SheetVirtualRowsProps {
  rows: SheetRow[];
  visibleCols: Column[];
  virtualizer: Virtualizer<HTMLDivElement, Element>;
  onCellSave: (rowId: number, colId: number, value: string) => void;
  onDeleteRow: (rowId: number) => void;
  onStudentClick?: (studentId: number, studentName: string) => void;
}

export function SheetVirtualRows({
  rows,
  visibleCols,
  virtualizer,
  onCellSave,
  onDeleteRow,
  onStudentClick,
}: SheetVirtualRowsProps) {
  const virtualItems = virtualizer.getVirtualItems();
  const totalHeight = virtualizer.getTotalSize();

  if (virtualItems.length === 0) return null;

  const topSpacerHeight = virtualItems[0].start;

  const lastItem = virtualItems[virtualItems.length - 1];
  const bottomSpacerHeight = totalHeight - (lastItem.start + lastItem.size);

  return (
    <tbody>
      {topSpacerHeight > 0 && (
        <tr>
          <td colSpan={4 + visibleCols.length} style={{ height: topSpacerHeight, padding: 0, border: 0 }} />
        </tr>
      )}

      {virtualItems.map((virtualRow) => {
        const row = rows[virtualRow.index];
        const hasProgress = row.studentId != null;
        return (
          <tr
            key={row.id}
            data-index={virtualRow.index}
            ref={virtualizer.measureElement}
            className="group hover:bg-gray-50/60 transition-colors"
          >
            <td className="border-b border-r border-gray-100 px-3 py-2">
              <div className="flex items-center gap-1.5">
                {row.transferredFromYear && (
                  <span
                    title={`Poeni preneti iz ${row.transferredFromYear}`}
                    className="w-2 h-2 rounded-full bg-amber-500 shrink-0"
                  />
                )}
                {hasProgress && onStudentClick ? (
                  <button
                    onClick={() => onStudentClick(row.studentId!, row.studentName ?? "")}
                    className="text-xs font-medium text-primary-300 hover:underline truncate text-left"
                    title="Prikaži napredak"
                  >
                    {row.studentName || "—"}
                  </button>
                ) : (
                  <span className="text-xs font-medium text-gray-800 truncate">
                    {row.studentName || <span className="text-gray-300 italic">—</span>}
                  </span>
                )}
              </div>
            </td>
            <td className="border-b border-r border-gray-100 px-3 py-2 text-xs text-gray-500 font-mono">
              {row.indexNumber || <span className="text-gray-300">—</span>}
            </td>
            {visibleCols.map(col => (
              <Cell
                key={col.id}
                rowId={row.id}
                colId={col.id}
                value={row.computedCells[col.id] ?? ""}
                isFormula={col.type === "formula"}
                isText={col.type === "text"}
                onSave={onCellSave}
              />
            ))}
            <td className="border-b border-gray-100 px-2 py-2 flex items-center justify-center">
              <button
                onClick={() => onDeleteRow(row.id)}
                className="group-hover:opacity-100 w-5 h-5 flex text-center items-center justify-center rounded text-red-600 hover:bg-red-50 hover:text-red-600 transition-all"
              >
                <X size={14} />
              </button>
            </td>
          </tr>
        );
      })}

      {bottomSpacerHeight > 0 && (
        <tr>
          <td colSpan={4 + visibleCols.length} style={{ height: bottomSpacerHeight, padding: 0, border: 0 }} />
        </tr>
      )}
    </tbody>
  );
}
