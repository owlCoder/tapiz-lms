// Editable table cell that saves on blur or Enter; edit state is controlled by the grid so Enter/Tab/arrows can move editing between cells.
import { memo, useState, useEffect, useRef } from "react";
import { numVal } from "../../../../utils/scoreSheet";

export type CellNavDirection = "up" | "down" | "left" | "right";

interface Props {
  value: string;
  isFormula: boolean;
  isText: boolean;
  isReadOnly?: boolean;
  isSelected: boolean;
  passThreshold: number | null;
  rowId: number;
  colId: number;
  isEditing: boolean;
  onSave: (rowId: number, colId: number, v: string) => void;
  onStartEdit: (rowId: number, colId: number) => void;
  onSelect: (rowId: number, colId: number) => void;
  onStopEdit: (rowId: number, colId: number) => void;
  onNavigate: (rowId: number, colId: number, dir: CellNavDirection) => void;
}

export const Cell = memo(({ value, isFormula, isText, isReadOnly = false, isSelected, passThreshold, rowId, colId, isEditing, onSave, onStartEdit, onSelect, onStopEdit, onNavigate }: Props) => {
  const [draft, setDraft] = useState(value);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const committedRef = useRef(false);
  /** Set when the cell was opened by typing; what was typed replaces the old value. */
  const typedRef = useRef(false);
  useEffect(() => { setDraft(value); }, [value]);

  const commit = () => {
    if (committedRef.current) return;
    committedRef.current = true;
    if (draft !== value) onSave(rowId, colId, draft);
  };

  const cancel = () => {
    committedRef.current = true;
    setDraft(value);
    onStopEdit(rowId, colId);
  };

  const commitAndNavigate = (e: React.KeyboardEvent, dir: CellNavDirection) => {
    e.preventDefault();
    commit();
    onNavigate(rowId, colId, dir);
  };

  const autoResize = (el: HTMLTextAreaElement) => {
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 160) + "px";
  };

  useEffect(() => {
    if (!isEditing) return;
    committedRef.current = false;
    if (textareaRef.current) {
      autoResize(textareaRef.current);
      textareaRef.current.focus();

      const len = textareaRef.current.value.length;
      textareaRef.current.setSelectionRange(len, len);
    }
    if (typedRef.current) typedRef.current = false;
    else inputRef.current?.select();
  }, [isEditing]);

  // Red only under a threshold the teacher set.
  const parsed = isText ? Number.NaN : numVal(value);
  const points = Number.isFinite(parsed) ? parsed : null;
  const failed = points != null && passThreshold != null && points < passThreshold;

  if (isFormula) {
    const n = points;
    return (
      <td
        className={`sheet-score is-formula px-2 py-1 text-right outline-none ${failed ? "is-failed" : ""}`}
        data-selected={isSelected ? "true" : undefined}
        tabIndex={isSelected ? 0 : -1}
        onClick={() => onSelect(rowId, colId)}
      >
        <span className="font-semibold">{n != null ? n.toFixed(2).replace(/\.?0+$/, "") : "-"}</span>
      </td>
    );
  }

  return (
    <td
      className={`${isText ? "" : "sheet-score"} px-0 py-0 outline-none ${failed ? "is-failed" : ""}`}
      data-selected={isSelected ? "true" : undefined}
      tabIndex={isSelected ? 0 : -1}
      onClick={(event) => { onSelect(rowId, colId); if (!isEditing) event.currentTarget.focus(); }}
      onDoubleClick={() => {
        onSelect(rowId, colId);
        if (!isReadOnly) onStartEdit(rowId, colId);
      }}
      onKeyDown={(event) => {
        if (!isReadOnly && !isEditing && (event.key === "Enter" || event.key === "F2")) {
          event.preventDefault();
          onStartEdit(rowId, colId);
        } else if (!isReadOnly && !isEditing && !event.ctrlKey && !event.metaKey && !event.altKey && (isText ? event.key.length === 1 : /^[0-9-]$/.test(event.key))) {
          event.preventDefault();
          typedRef.current = true;
          setDraft(event.key);
          onStartEdit(rowId, colId);
        } else if (!isReadOnly && !isEditing && (event.key === "Delete" || event.key === "Backspace") && value !== "") {
          event.preventDefault();
          onSave(rowId, colId, "");
        }
      }}
    >
      {isEditing ? (
        isText ? (
          <textarea
            ref={textareaRef}
            autoFocus
            value={draft}
            onChange={(e) => { setDraft(e.target.value); autoResize(e.target); }}
            onBlur={() => { commit(); onStopEdit(rowId, colId); }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) commitAndNavigate(e, "down");
              if (e.key === "Tab") commitAndNavigate(e, e.shiftKey ? "left" : "right");
              if (e.key === "Escape") cancel();
            }}
            className="w-full px-2 py-1 bg-ink-200 border-2 border-primary-300 rounded-sm outline-none text-txt-1 resize-none overflow-hidden"
            style={{ minWidth: 80, minHeight: 32 }}
            rows={1}
          />
        ) : (
          <input ref={inputRef} autoFocus value={draft} type="number"
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => { commit(); onStopEdit(rowId, colId); }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === "ArrowDown") commitAndNavigate(e, "down");
              if (e.key === "ArrowUp") commitAndNavigate(e, "up");
              if (e.key === "ArrowLeft") commitAndNavigate(e, "left");
              if (e.key === "ArrowRight") commitAndNavigate(e, "right");
              if (e.key === "Tab") commitAndNavigate(e, e.shiftKey ? "left" : "right");
              if (e.key === "Escape") cancel();
            }}
            className="w-full h-full px-2 py-1 bg-ink-200 border-2 border-primary-300 rounded-sm outline-none text-txt-1" style={{ minWidth: 80 }}
          />
        )
      ) : (
        <>
          <div
            className={`min-h-7 cursor-default px-2 py-1 ${isText ? "text-xs" : "text-right"} ${!value ? "text-txt-4" : "text-txt-1"}`}
            style={isText ? { whiteSpace: "pre-wrap", wordBreak: "break-word", minWidth: 80 } : {}}
          >
            {value || "-"}
          </div>
        </>
      )}
    </td>
  );
});
