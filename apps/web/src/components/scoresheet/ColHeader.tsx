import { memo, useState, useEffect, useRef } from "react";
import * as Icon from "../../components/icons";
import type { SheetColumn } from "../../services/scoreSheetService";

interface Props {
  col: SheetColumn;
  onRename: (id: number, name: string) => void;
  onDelete: (id: number) => void;
  onToggleHide: (id: number, v: boolean) => void;
  onEdit: (col: SheetColumn) => void;
  dragging: boolean;
  onDragStart: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: () => void;
  isSorted: boolean;
  sortDir: "asc" | "desc" | null;
  onSort: () => void;
}

export const ColHeader = memo(({
  col, onRename, onDelete, onToggleHide, onEdit,
  dragging, onDragStart, onDragOver, onDrop, isSorted, sortDir, onSort
}: Props) => {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(col.name);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const commit = () => {
    setEditing(false);
    if (val.trim() && val !== col.name) onRename(col.id, val.trim());
  };

  const typeColor =
    col.type === "formula" ? "text-blue-600" :
      col.type === "text" ? "text-sky-600" : "text-emerald-600";
  const typeBg =
    col.type === "formula" ? "bg-blue-50" :
      col.type === "text" ? "bg-sky-50" : "bg-emerald-50";

  return (
    <th
      onClick={onSort}
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      className={`select-none border-b border-r border-gray-200 bg-gray-50 px-0 py-0 text-left font-medium text-gray-700 text-xs whitespace-nowrap transition-all ${dragging ? "opacity-40 bg-primary-50" : ""}`}
      style={{ minWidth: 120, maxWidth: 200, position: "relative" }}
    >
      <div className="flex items-center gap-1 px-3 py-2">
        {/* Sort icon */}
        {isSorted
          ? (sortDir === "asc"
            ? <Icon.ChevronUp size={11} className="text-primary-600 shrink-0" />
            : <Icon.ChevronDown size={11} className="text-primary-600 shrink-0" />)
          : <Icon.ChevronUp size={11} className="opacity-30 shrink-0" />
        }

        {/* Type badge */}
        <span className={`text-[10px] font-bold px-1 py-0.5 rounded shrink-0 ${typeBg} ${typeColor}`}>
          {col.type === "formula" ? "fx" : col.type === "text" ? "T" : "#"}
        </span>

        {/* Name / inline edit */}
        {editing ? (
          <input
            autoFocus
            value={val}
            onChange={e => setVal(e.target.value)}
            onBlur={commit}
            onKeyDown={e => {
              if (e.key === "Enter") commit();
              if (e.key === "Escape") { setVal(col.name); setEditing(false); }
            }}
            onClick={e => e.stopPropagation()}
            className="flex-1 min-w-0 bg-white border border-primary-400 rounded px-1 py-0 text-xs outline-none"
          />
        ) : (
          <span
            className="flex-1 min-w-0 truncate cursor-text"
            onDoubleClick={e => { e.stopPropagation(); setEditing(true); }}
          >
            {col.name}
          </span>
        )}

        {/* Max points */}
        {col.maxPoints != null && (
          <span className="text-[10px] text-gray-400 shrink-0">/{col.maxPoints}</span>
        )}

        {/* Context menu */}
        <div className="relative shrink-0" ref={menuRef} onClick={e => e.stopPropagation()}>
          <button
            onClick={() => setMenu(v => !v)}
            className="w-5 h-5 flex items-center justify-center rounded hover:bg-gray-200 text-gray-400 hover:text-gray-700 transition-colors"
          >
            <Icon.Info size={12} />
          </button>

          {menu && (
            <div className="absolute right-0 top-full mt-1 z-50 bg-white border border-gray-200 rounded-lg shadow-xl py-1 w-48 text-xs">
              <button
                className="w-full text-left px-3 py-2 hover:bg-gray-50 flex items-center gap-2 text-gray-500 hover:text-gray-800 transition-colors"
                onClick={() => { setEditing(true); setMenu(false); }}
              >
                <Icon.Edit size={13} /> Preimenuj
              </button>
              <button
                className="w-full text-left px-3 py-2 hover:bg-gray-50 flex items-center gap-2 text-gray-500 hover:text-primary-700 transition-colors"
                onClick={() => { onEdit(col); setMenu(false); }}
              >
                <Icon.Hash size={13} /> Izmeni kolonu
              </button>
              <button
                className="w-full text-left px-3 py-2 hover:bg-gray-50 flex items-center gap-2 text-gray-500 hover:text-amber-700 transition-colors"
                onClick={() => { onToggleHide(col.id, true); setMenu(false); }}
              >
                <Icon.EyeOff size={13} /> Sakrij kolonu
              </button>
              <hr className="my-1 border-gray-100" />
              <button
                className="w-full text-left px-3 py-2 hover:bg-gray-50 flex items-center gap-2 text-gray-500 hover:text-red-600 transition-colors"
                onClick={() => { onDelete(col.id); setMenu(false); }}
              >
                <Icon.Trash size={13} /> Obriši kolonu
              </button>
            </div>
          )}
        </div>
      </div>
    </th>
  );
});