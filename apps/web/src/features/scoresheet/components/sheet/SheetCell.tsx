// Editable table cell that saves on blur or Enter.
import { memo, useState, useEffect, useRef } from "react";
import { numVal } from "../../../../utils/scoreSheet";

interface Props {
  value: string;
  isFormula: boolean;
  isText: boolean;
  isReadOnly?: boolean;
  rowId: number;
  colId: number;
  onSave: (rowId: number, colId: number, v: string) => void;
}

export const Cell = memo(({ value, isFormula, isText, isReadOnly = false, rowId, colId, onSave }: Props) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { setDraft(value); }, [value]);

  const commit = () => {
    setEditing(false);
    if (draft !== value) onSave(rowId, colId, draft);
  };

  const autoResize = (el: HTMLTextAreaElement) => {
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 160) + "px";
  };

  useEffect(() => {
    if (editing && textareaRef.current) {
      autoResize(textareaRef.current);
      textareaRef.current.focus();

      const len = textareaRef.current.value.length;
      textareaRef.current.setSelectionRange(len, len);
    }
  }, [editing]);

  if (isFormula) {
    const n = numVal(value);
    return (
      <td className="border-b border-r border-gray-100 px-3 py-2 text-xs text-center bg-primary-50">
        <span className="font-semibold text-primary-700">{n != null ? n.toFixed(2).replace(/\.?0+$/, "") : "—"}</span>
      </td>
    );
  }

  return (
    <td
      className="border-b border-r border-gray-100 px-0 py-0 text-xs"
      onDoubleClick={() => {
        if (!isReadOnly) setEditing(true);
      }}
    >
      {editing ? (
        isText ? (
          <textarea
            ref={textareaRef}
            autoFocus
            value={draft}
            onChange={(e) => { setDraft(e.target.value); autoResize(e.target); }}
            onBlur={commit}
            onKeyDown={(e) => {

              if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); commit(); }
              if (e.key === "Escape") { setDraft(value); setEditing(false); }
            }}
            className="w-full px-3 py-2 bg-primary-50 border-2 border-primary-400 outline-none text-gray-900 resize-none overflow-hidden"
            style={{ minWidth: 80, minHeight: 32 }}
            rows={1}
          />
        ) : (
          <input autoFocus value={draft} type="number"
            onChange={(e) => setDraft(e.target.value)} onBlur={commit}
            onKeyDown={(e) => { if (e.key === "Enter") commit(); if (e.key === "Escape") { setDraft(value); setEditing(false); } }}
            className="w-full h-full px-3 py-2 bg-primary-50 border-2 border-primary-400 outline-none text-gray-900" style={{ minWidth: 80 }}
          />
        )
      ) : (
        <div
          className={`px-3 py-2 cursor-default min-h-8 ${!value ? "text-gray-300" : "text-gray-800"}`}
          style={isText ? { whiteSpace: "pre-wrap", wordBreak: "break-word", minWidth: 80 } : {}}
        >
          {value || "—"}
        </div>
      )}
    </td>
  );
});
