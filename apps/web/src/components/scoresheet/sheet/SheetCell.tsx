import { memo, useState, useEffect } from "react";
import { numVal } from "../../../helpers/scoreSheetHelpers";

interface Props {
  value: string;
  isFormula: boolean;
  isText: boolean;
  rowId: number;
  colId: number;
  onSave: (rowId: number, colId: number, v: string) => void;
}

export const Cell = memo(({ value, isFormula, isText, rowId, colId, onSave }: Props) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  useEffect(() => { setDraft(value); }, [value]);
  const commit = () => { setEditing(false); if (draft !== value) onSave(rowId, colId, draft); };

  if (isFormula) {
    const n = numVal(value);
    return (
      <td className="border-b border-r border-gray-100 px-3 py-2 text-xs text-center bg-blue-50/40">
        <span className="font-semibold text-blue-700">{n != null ? n.toFixed(2).replace(/\.?0+$/, "") : "—"}</span>
      </td>
    );
  }
  return (
    <td className="border-b border-r border-gray-100 px-0 py-0 text-xs" onDoubleClick={() => setEditing(true)}>
      {editing ? (
        <input autoFocus value={draft} type={isText ? "text" : "number"}
          onChange={(e) => setDraft(e.target.value)} onBlur={commit}
          onKeyDown={(e) => { if (e.key === "Enter") commit(); if (e.key === "Escape") { setDraft(value); setEditing(false); } }}
          className="w-full h-full px-3 py-2 bg-primary-50 border-2 border-primary-400 outline-none text-gray-900" style={{ minWidth: 80 }}
        />
      ) : (
        <div className={`px-3 py-2 cursor-default min-h-8 ${!value ? "text-gray-300" : "text-gray-800"}`}>{value || "—"}</div>
      )}
    </td>
  );
});
