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
  rowId: number;
  colId: number;
  isEditing: boolean;
  onSave: (rowId: number, colId: number, v: string) => void;
  onStartEdit: (rowId: number, colId: number) => void;
  onSelect: (rowId: number, colId: number) => void;
  onStopEdit: (rowId: number, colId: number) => void;
  onNavigate: (rowId: number, colId: number, dir: CellNavDirection) => void;
}

export const Cell = memo(({ value, isFormula, isText, isReadOnly = false, isSelected, rowId, colId, isEditing, onSave, onStartEdit, onSelect, onStopEdit, onNavigate }: Props) => {
  const [draft, setDraft] = useState(value);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const committedRef = useRef(false);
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
    inputRef.current?.select();
  }, [isEditing]);

  if (isFormula) {
    const n = numVal(value);
    return (
      <td
        className="border-b border-r border-border/55 bg-primary-300/5 px-3 py-2.5 text-center text-xs outline-none"
        data-selected={isSelected ? "true" : undefined}
        tabIndex={isSelected ? 0 : -1}
        onClick={() => onSelect(rowId, colId)}
      >
        <span className="font-semibold text-primary-300">{n != null ? n.toFixed(2).replace(/\.?0+$/, "") : "-"}</span>
      </td>
    );
  }

  return (
    <td
      className={`border-b border-r border-border/55 px-0 py-0 text-xs outline-none transition-colors ${isEditing ? "bg-primary-300/8" : ""}`}
      data-selected={isSelected ? "true" : undefined}
      tabIndex={isSelected ? 0 : -1}
      onClick={() => onSelect(rowId, colId)}
      onDoubleClick={() => {
        onSelect(rowId, colId);
        if (!isReadOnly) onStartEdit(rowId, colId);
      }}
      onKeyDown={(event) => {
        if (!isReadOnly && !isEditing && (event.key === "Enter" || event.key === "F2")) {
          event.preventDefault();
          onStartEdit(rowId, colId);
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
            className="w-full px-3 py-2.5 bg-ink-200 border-2 border-primary-300 rounded-sm outline-none text-txt-1 resize-none overflow-hidden"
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
            className="w-full h-full px-3 py-2.5 bg-ink-200 border-2 border-primary-300 rounded-sm outline-none text-txt-1" style={{ minWidth: 80 }}
          />
        )
      ) : (
        <div
          className={`px-3 py-2.5 cursor-default min-h-9 ${!value ? "text-txt-4" : "text-txt-2"}`}
          style={isText ? { whiteSpace: "pre-wrap", wordBreak: "break-word", minWidth: 80 } : {}}
        >
          {value || "-"}
        </div>
      )}
    </td>
  );
});
