// Renders only the visible subset of sheet rows for performance.
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Virtualizer } from "@tanstack/react-virtual";
import { Column } from "../../../../shared/models/Column";
import { SheetRow } from "../../../../shared/models/SheetRow";
import { Cell, CellNavDirection } from "../sheet/SheetCell";
import { X } from "@tapizlabs/ui";

interface InlineTextCellProps {
  value: string | null;
  isReadOnly: boolean;
  onSave: (v: string | null) => void;
  placeholder?: string;
  mono?: boolean;
}

function InlineTextCell({ value, isReadOnly, onSave, placeholder, mono }: InlineTextCellProps) {
  const { t } = useTranslation("scoresheet");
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
        className={`w-full px-3 py-2.5 bg-ink-200 border-2 border-primary-300 rounded-sm outline-none text-txt-1 text-xs${mono ? "" : ""}`}
        style={{ minWidth: 80 }}
      />
    );
  }

  return (
    <div
      onDoubleClick={() => { if (!isReadOnly) setEditing(true); }}
      className={`px-3 py-2.5 min-h-9 cursor-default text-xs${mono ? " whitespace-nowrap" : ""} ${value ? "text-txt-1" : "text-txt-3 italic"}`}
      title={isReadOnly ? undefined : t("grid.editCellHint")}
    >
      {value || (placeholder ?? "-")}
    </div>
  );
}

interface SheetVirtualRowsProps {
  rows: SheetRow[];
  visibleCols: Column[];
  virtualizer: Virtualizer<HTMLDivElement, Element>;
  isReadOnly: boolean;
  editCell: { rowId: number; colId: number } | null;
  selectedCell: { rowId: number; colId: number } | null;
  onCellSave: (rowId: number, colId: number, value: string) => void;
  onStartEditCell: (rowId: number, colId: number) => void;
  onSelectCell: (rowId: number, colId: number) => void;
  onStopEditCell: (rowId: number, colId: number) => void;
  onNavigateCell: (rowId: number, colId: number, dir: CellNavDirection) => void;
  onDeleteRow: (rowId: number) => void;
  onRowInfoSave: (rowId: number, studentName: string | null, indexNumber: string | null) => void;
  deleteEnabled: boolean;
}

export function SheetVirtualRows({
  rows,
  visibleCols,
  virtualizer,
  isReadOnly,
  editCell,
  selectedCell,
  onCellSave,
  onStartEditCell,
  onSelectCell,
  onStopEditCell,
  onNavigateCell,
  onDeleteRow,
  onRowInfoSave,
  deleteEnabled,
}: SheetVirtualRowsProps) {
  const { t } = useTranslation("scoresheet");
  const virtualItems = virtualizer.getVirtualItems();
  const totalHeight = virtualizer.getTotalSize();

  if (virtualItems.length === 0) return null;

  const topSpacerHeight = virtualItems[0].start;

  const lastItem = virtualItems[virtualItems.length - 1];
  const bottomSpacerHeight = totalHeight - (lastItem.start + lastItem.size);
  const colCount = (deleteEnabled ? 3 : 2) + visibleCols.length;

  return (
    <tbody>
      {topSpacerHeight > 0 && (
        <tr>
          <td colSpan={colCount} style={{ height: topSpacerHeight, padding: 0, border: 0 }} />
        </tr>
      )}

      {virtualItems.map((virtualRow) => {
        const row = rows[virtualRow.index];
        const isOdd = virtualRow.index % 2 === 1;
        return (
          <tr
            key={row.id}
            data-index={virtualRow.index}
            ref={virtualizer.measureElement}
            className={`group transition-colors hover:bg-(--tapiz-selected-soft) ${isOdd ? "bg-ink-200/25" : ""}`}
          >
            <td className={`scoresheet-frozen-student border-b border-r border-border/55 px-0 py-0 ${isOdd ? "bg-ink-200" : "bg-ink-100"}`}>
              <div className="flex items-center gap-1.5">
                {row.transferredFromYear && (
                  <span
                    title={t("grid.transferredFrom", { year: row.transferredFromYear })}
                    className="ml-3 w-2 h-2 rounded-full bg-signal-400 shrink-0"
                  />
                )}
                <InlineTextCell
                  value={row.studentName}
                  isReadOnly={isReadOnly}
                  onSave={(v) => onRowInfoSave(row.id, v, row.indexNumber)}
                  placeholder="-"
                />
              </div>
            </td>
            <td className={`scoresheet-frozen-index border-b border-r border-border/55 px-0 py-0 ${isOdd ? "bg-ink-200" : "bg-ink-100"}`}>
              <InlineTextCell
                value={row.indexNumber}
                isReadOnly={isReadOnly}
                onSave={(v) => onRowInfoSave(row.id, row.studentName, v)}
                placeholder="-"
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
                isEditing={editCell?.rowId === row.id && editCell?.colId === col.id}
                isSelected={selectedCell?.rowId === row.id && selectedCell?.colId === col.id}
                onSave={onCellSave}
                onStartEdit={onStartEditCell}
                onSelect={onSelectCell}
                onStopEdit={onStopEditCell}
                onNavigate={onNavigateCell}
              />
            ))}
            {deleteEnabled && (
              <td className="border-b border-border/55 px-2 py-2 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => onDeleteRow(row.id)}
                  disabled={isReadOnly}
                  title={t("confirm.deleteRowTitle")}
                  aria-label={t("confirm.deleteRowTitle")}
                  className="group-hover:opacity-100 w-5 h-5 flex text-center items-center justify-center rounded-md text-warn hover:bg-warn/10 transition-all disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <X size={14} />
                </button>
              </td>
            )}
          </tr>
        );
      })}

      {bottomSpacerHeight > 0 && (
        <tr>
          <td colSpan={colCount} style={{ height: bottomSpacerHeight, padding: 0, border: 0 }} />
        </tr>
      )}
    </tbody>
  );
}
