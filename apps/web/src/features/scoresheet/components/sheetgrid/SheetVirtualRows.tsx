// Renders only the visible subset of sheet rows for performance.
import { useState } from "react";
import { Virtualizer } from "@tanstack/react-virtual";
import { Column } from "../../../../shared/models/Column";
import { SheetRow } from "../../../../shared/models/SheetRow";
import { Cell } from "../sheet/SheetCell";
import { X } from "@tapizlabs/ui";

interface InlineTextCellProps {
  value: string | null;
  isReadOnly: boolean;
  onSave: (v: string | null) => void;
  placeholder?: string;
  mono?: boolean;
}

function InlineTextCell({ value, isReadOnly, onSave, placeholder, mono }: InlineTextCellProps) {
  const [editing, setEditing] = useState(false);
  const [prevValue, setPrevValue] = useState(value);
  const [draft, setDraft] = useState(value ?? "");
  if (prevValue !== value) {
    setPrevValue(value);
    setDraft(value ?? "");
  }

  const commit = () => {
    setEditing(false);
    const next = draft.trim() === "" ? null : draft.trim();
    if (next !== value) onSave(next);
  };

  if (editing) {
    return (
      <input
        autoFocus
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit();
          if (e.key === "Escape") { setDraft(value ?? ""); setEditing(false); }
        }}
        className={`w-full px-3 py-2 bg-ink-200 border-2 border-primary-300 outline-none text-txt-1 text-xs${mono ? " font-mono" : ""}`}
        style={{ minWidth: 80 }}
      />
    );
  }

  return (
    <div
      onDoubleClick={() => { if (!isReadOnly) setEditing(true); }}
      className={`px-3 py-2 min-h-8 cursor-default text-xs${mono ? " font-mono whitespace-nowrap" : ""} ${value ? "text-txt-1" : "text-txt-3 italic"}`}
      title={isReadOnly ? undefined : "Dvaput kliknite da promenite"}
    >
      {value || (placeholder ?? "—")}
    </div>
  );
}

interface SheetVirtualRowsProps {
  rows: SheetRow[];
  visibleCols: Column[];
  virtualizer: Virtualizer<HTMLDivElement, Element>;
  isReadOnly: boolean;
  onCellSave: (rowId: number, colId: number, value: string) => void;
  onDeleteRow: (rowId: number) => void;
  onRowInfoSave: (rowId: number, studentName: string | null, indexNumber: string | null) => void;
}

export function SheetVirtualRows({
  rows,
  visibleCols,
  virtualizer,
  isReadOnly,
  onCellSave,
  onDeleteRow,
  onRowInfoSave,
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
        return (
          <tr
            key={row.id}
            data-index={virtualRow.index}
            ref={virtualizer.measureElement}
            className="group hover:bg-ink-100/60 transition-colors"
          >
            <td className="border-b border-r border-border px-0 py-0">
              <div className="flex items-center gap-1.5">
                {row.transferredFromYear && (
                  <span
                    title={`Poeni preneti iz ${row.transferredFromYear}`}
                    className="ml-3 w-2 h-2 rounded-full bg-amber-500 shrink-0"
                  />
                )}
                <InlineTextCell
                  value={row.studentName}
                  isReadOnly={isReadOnly}
                  onSave={(v) => onRowInfoSave(row.id, v, row.indexNumber)}
                  placeholder="—"
                />
              </div>
            </td>
            <td className="border-b border-r border-border px-0 py-0">
              <InlineTextCell
                value={row.indexNumber}
                isReadOnly={isReadOnly}
                onSave={(v) => onRowInfoSave(row.id, row.studentName, v)}
                placeholder="—"
                mono
              />
            </td>
            {visibleCols.map(col => (
              <Cell
                key={col.id}
                rowId={row.id}
                colId={col.id}
                value={row.computedCells[col.id] ?? ""}
                isFormula={col.type === "formula"}
                isText={col.type === "text"}
                isReadOnly={isReadOnly}
                onSave={onCellSave}
              />
            ))}
            <td className="border-b border-border px-2 py-2 flex items-center justify-center">
              <button
                onClick={() => onDeleteRow(row.id)}
                disabled={isReadOnly}
                className="group-hover:opacity-100 w-5 h-5 flex text-center items-center justify-center rounded text-red-600 hover:bg-red-50 hover:text-red-600 transition-all disabled:cursor-not-allowed disabled:opacity-40"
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
