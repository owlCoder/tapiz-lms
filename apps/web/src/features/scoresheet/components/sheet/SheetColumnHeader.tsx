// Draggable column header with rename, hide, and delete actions.
import { memo, useState, useEffect, useRef } from "react";
import { Column } from "../../../../shared/models/Column";
import { ChevronUp, ChevronDown, Edit, EyeOff, Trash, FormulaIcon, NumberIcon, TextIcon, Gear } from "@tapizlabs/ui";
import { Tooltip } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

interface Props {
  col: Column;
  onRename: (id: number, name: string) => void;
  onDelete: (id: number) => void;
  onToggleHide: (id: number, v: boolean) => void;
  onEdit: (col: Column) => void;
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
  const { t } = useNamespace("scoresheet");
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

  // Why students can't see this column yet, if anything. `studentVisible` is a hard gate;
  // `releaseAt` only withholds while it's still in the future.
  const withheldReason =
    col.studentVisible === false
      ? t("colHeader.notPublished")
      : col.releaseAt && new Date(col.releaseAt).getTime() > Date.now()
        ? t("colHeader.scheduled", { date: new Date(col.releaseAt).toLocaleString() })
        : null;

  const TypeIcon =
    col.type === "formula" ? FormulaIcon :
      col.type === "text" ? TextIcon : NumberIcon;
  // Column type is a category, not a status: only computed columns get the accent.
  const typeColor = col.type === "formula" ? "sheet-head-mark" : "sheet-head-muted";
  const typeTooltip = t(`columnTypeTooltip.${col.type}`);

  return (
    <th
      onClick={onSort}
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      className={`select-none px-0 py-0 text-left whitespace-nowrap ${dragging ? "opacity-40" : ""}`}
      style={{ minWidth: 120, maxWidth: 200, position: "relative" }}
    >
      <div className="flex items-center gap-1 px-3 py-2.5">
        {}
        {isSorted
          ? (sortDir === "asc"
            ? <ChevronUp size={11} className="sheet-head-mark shrink-0" />
            : <ChevronDown size={11} className="sheet-head-mark shrink-0" />)
          : <ChevronUp size={11} className="opacity-30 shrink-0" />
        }

        {}
        <Tooltip text={typeTooltip} position="bottom">
          <span className={`shrink-0 ${typeColor}`}>
            <TypeIcon size={12} />
          </span>
        </Tooltip>

        {}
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
            className="flex-1 min-w-0 rounded px-1 py-0 text-xs outline-none"
          />
        ) : (
          <span
            className="flex-1 min-w-0 truncate cursor-text"
            onDoubleClick={e => { e.stopPropagation(); setEditing(true); }}
          >
            {col.name}
          </span>
        )}

        {}
        {col.maxPoints != null && (
          <span className="sheet-max shrink-0">/{col.maxPoints}</span>
        )}

        {}
        {withheldReason && (
          <Tooltip text={withheldReason} position="bottom">
            <span className="sheet-head-muted shrink-0">
              <EyeOff size={11} aria-label={withheldReason} />
            </span>
          </Tooltip>
        )}

        {}
        <div className="relative shrink-0" ref={menuRef} onClick={e => e.stopPropagation()}>
          <Tooltip text={t("columnOptions")} position="bottom">
            <button
              onClick={() => setMenu(v => !v)}
              aria-label={t("columnOptions")}
              className="sheet-head-button flex h-5 w-5 items-center justify-center rounded"
            >
              <Edit size={12} />
            </button>
          </Tooltip>

          {menu && (
            <div className="tapiz-card absolute right-0 top-full z-50 mt-1 w-48 p-1 text-xs">
              <button
                className="w-full text-left px-3 py-2 hover:bg-ink-200 flex items-center gap-2 text-txt-2 hover:text-txt-1 transition-colors rounded-md"
                onClick={() => { setEditing(true); setMenu(false); }}
              >
                <Edit size={13} /> {t("colMenu.rename")}
              </button>
              <button
                className="w-full text-left px-3 py-2 hover:bg-ink-200 flex items-center gap-2 text-txt-2 hover:text-txt-1 transition-colors rounded-md"
                onClick={() => { onEdit(col); setMenu(false); }}
              >
                <Gear size={13} /> {t("colMenu.edit")}
              </button>
              <button
                className="w-full text-left px-3 py-2 hover:bg-ink-200 flex items-center gap-2 text-txt-2 hover:text-txt-1 transition-colors rounded-md"
                onClick={() => { onToggleHide(col.id, true); setMenu(false); }}
              >
                <EyeOff size={13} /> {t("colMenu.hide")}
              </button>
              {/* Always offered: deleting asks for confirmation first. */}
              <hr className="border-border my-1" />
              <button
                className="w-full text-left px-3 py-2 hover:bg-warn/10 flex items-center gap-2 text-warn transition-colors rounded-md"
                onClick={() => { onDelete(col.id); setMenu(false); }}
              >
                <Trash size={13} /> {t("colMenu.delete")}
              </button>
            </div>
          )}
        </div>
      </div>
    </th>
  );
});

