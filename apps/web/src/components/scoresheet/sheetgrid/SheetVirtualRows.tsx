import { Virtualizer } from "@tanstack/react-virtual";
import { Column } from "../../../models/sheet/Column";
import { SheetRow } from "../../../models/sheet/SheetRow";
import { Cell } from "../sheet/SheetCell";


interface SheetVirtualRowsProps {
  rows: SheetRow[];
  visibleCols: Column[];
  virtualizer: Virtualizer<HTMLDivElement, Element>;
  onCellSave: (rowId: number, colId: number, value: string) => void;
  onDeleteRow: (rowId: number) => void;
}

export function SheetVirtualRows({
  rows,
  visibleCols,
  virtualizer,
  onCellSave,
  onDeleteRow,
}: SheetVirtualRowsProps) {
  const virtualItems = virtualizer.getVirtualItems();
  const totalHeight = virtualizer.getTotalSize();

  // No rows? nothing to render
  if (virtualItems.length === 0) return null;

  // Top spacer
  const topSpacerHeight = virtualItems[0].start;
  // Bottom spacer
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
        return (
          <tr
            key={row.id}
            data-index={virtualRow.index}
            ref={virtualizer.measureElement}
            className="group hover:bg-gray-50/60 transition-colors"
          >
            <td className="border-b border-r border-gray-100 px-3 py-2 text-xs text-gray-400">
              {virtualRow.index + 1}
            </td>
            <td className="border-b border-r border-gray-100 px-3 py-2">
              <div className="flex items-center gap-1.5">
                {row.transferredFromYear && (
                  <span
                    title={`Poeni preneti iz ${row.transferredFromYear}`}
                    className="w-2 h-2 rounded-full bg-amber-400 shrink-0"
                  />
                )}
                <span className="text-xs font-medium text-gray-800 truncate">
                  {row.studentName || <span className="text-gray-300 italic">—</span>}
                </span>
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
            <td className="border-b border-gray-100 px-2 py-2">
              <button
                onClick={() => onDeleteRow(row.id)}
                className="opacity-0 group-hover:opacity-100 w-5 h-5 flex items-center justify-center rounded text-gray-300 hover:text-red-500 hover:bg-red-50 transition-all"
              >
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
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