import { useLayoutEffect, useRef } from "react";
import type { CSSProperties, MouseEvent, PointerEvent } from "react";
import type { SlideElement, TableElement, TextElement } from "../../models";
import { RESIZE_HANDLES, type Rect, type ResizeHandle } from "../../models/geometry";
import { LineHitArea, SlideElementView } from "./SlideElementView";
import { docFromText, tableCellText, textFormattingOf, textOf } from "../editor/textElementFormat";
import { deckFontStack } from "../../templates/deckFonts";

const HANDLE_CURSOR: Record<ResizeHandle, string> = {
  nw: "nwse-resize", n: "ns-resize", ne: "nesw-resize", e: "ew-resize",
  se: "nwse-resize", s: "ns-resize", sw: "nesw-resize", w: "ew-resize",
};

const HANDLE_POS: Record<ResizeHandle, { left: string; top: string }> = {
  nw: { left: "0%",   top: "0%"   },
  n:  { left: "50%",  top: "0%"   },
  ne: { left: "100%", top: "0%"   },
  e:  { left: "100%", top: "50%"  },
  se: { left: "100%", top: "100%" },
  s:  { left: "50%",  top: "100%" },
  sw: { left: "0%",   top: "100%" },
  w:  { left: "0%",   top: "50%"  },
};

interface EditingCell {
  elementId: string;
  index: number;
}

export interface SlideElementLayerProps {
  elements: SlideElement[];
  selectedId: string | null;
  selectedIds?: string[];
  editable: boolean;
  presenting: boolean;
  scale: number;
  editingTextId: string | null;
  editingCell: EditingCell | null;
  marquee: Rect | null;
  onSelect: (id: string | null) => void;
  onToggleSelect?: (id: string) => void;
  onChange: (elementId: string, patch: Partial<SlideElement>) => void;
  onChangeTableCell?: (elementId: string, cellIndex: number, text: string) => void;
  onCommit: () => void;
  onSetEditingTextId: (id: string | null) => void;
  onSetEditingCell: (cell: EditingCell | null) => void;
  beginMove: (
    event: PointerEvent,
    target?: SlideElement,
    groupTargets?: SlideElement[],
  ) => void;
  beginResize: (handle: ResizeHandle) => (event: PointerEvent) => void;
  beginRotate: (event: PointerEvent) => void;
  onPointerMove: (event: PointerEvent) => void;
  onPointerUp: (event: PointerEvent) => void;
  marqueeMoved: () => boolean;
  onContextMenu: (event: MouseEvent, element: SlideElement) => void;
}

function InlineTextEditor({
  element,
  onChange,
  onDone,
}: {
  element: TextElement;
  onChange: (content: TextElement["content"]) => void;
  onDone: () => void;
}) {
  const editorRef = useRef<HTMLDivElement>(null);
  const initialTextRef = useRef(textOf(element));
  const formatting = textFormattingOf(element);
  const verticalAlign = element.vAlign ?? "top";
  const justifyContent = verticalAlign === "middle"
    ? "center"
    : verticalAlign === "bottom" ? "flex-end" : "flex-start";

  useLayoutEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.innerText = initialTextRef.current;
    editor.focus();
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(editor);
    range.collapse(false);
    selection?.removeAllRanges();
    selection?.addRange(range);
  }, [element.id]);

  return (
    <div className="flex h-full w-full flex-col overflow-hidden" style={{ justifyContent }}>
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        className="slides-inline-text-editor h-full w-full"
        style={{
          color: formatting.color,
          fontFamily: deckFontStack(formatting.fontFamily),
          fontSize: formatting.fontSize,
          fontWeight: formatting.bold ? 760 : 400,
          textAlign: formatting.align,
          lineHeight: element.lineHeight,
          letterSpacing: element.letterSpacing === undefined ? undefined : `${element.letterSpacing}px`,
        }}
        onPointerDown={(event) => event.stopPropagation()}
        onDoubleClick={(event) => event.stopPropagation()}
        onInput={(event) => {
          const value = event.currentTarget.innerText.replace(/\r/g, "");
          onChange(docFromText(value, formatting));
        }}
        onBlur={onDone}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            event.currentTarget.blur();
          }
        }}
      />
    </div>
  );
}

function cellIndexAt(element: TableElement, event: MouseEvent<HTMLDivElement>): number {
  const rect = event.currentTarget.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return 0;

  const fx = (event.clientX - rect.left) / rect.width;
  const fy = (event.clientY - rect.top) / rect.height;

  const { rows, columns } = element;
  const weights = element.columnWidths?.length === columns
    ? element.columnWidths
    : Array.from({ length: columns }, () => 1);
  const totalWeight = weights.reduce((sum, w) => sum + w, 0) || columns;

  let column = columns - 1;
  let cursor = 0;
  for (let c = 0; c < columns; c++) {
    cursor += weights[c] / totalWeight;
    if (fx < cursor) { column = c; break; }
  }

  const row = Math.min(rows - 1, Math.max(0, Math.floor(fy * rows)));
  return row * columns + Math.min(columns - 1, Math.max(0, column));
}

function InlineTableCellEditor({
  element,
  cellIndex,
  onChange,
  onDone,
}: {
  element: TableElement;
  cellIndex: number;
  onChange: (text: string) => void;
  onDone: () => void;
}) {
  const editorRef = useRef<HTMLDivElement>(null);
  const initialTextRef = useRef(tableCellText(element, cellIndex));

  const { rows, columns } = element;
  const row = Math.floor(cellIndex / columns);
  const column = cellIndex % columns;
  const padding = element.cellPadding ?? 12;

  const weights = element.columnWidths?.length === columns
    ? element.columnWidths
    : Array.from({ length: columns }, () => 1);
  const totalWeight = weights.reduce((sum, w) => sum + w, 0) || columns;

  const left = weights.slice(0, column).reduce((sum, w) => sum + w, 0) / totalWeight * element.w;
  const width = (weights[column] / totalWeight) * element.w;
  const rowHeight = element.h / rows;

  useLayoutEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.innerText = initialTextRef.current;
    editor.focus();
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(editor);
    range.collapse(false);
    selection?.removeAllRanges();
    selection?.addRange(range);
  }, [element.id, cellIndex]);

  return (
    <div
      ref={editorRef}
      contentEditable
      suppressContentEditableWarning
      className="slides-inline-text-editor absolute"
      style={{
        left: left + padding,
        top: row * rowHeight + padding,
        width: Math.max(1, width - padding * 2),
        height: Math.max(1, rowHeight - padding * 2),
        fontWeight: element.headerRow && row === 0 ? 700 : undefined,
        display: "flex",
        alignItems: "center",
        overflow: "hidden",
      }}
      onPointerDown={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      onInput={(event) => onChange(event.currentTarget.innerText.replace(/\r/g, ""))}
      onBlur={onDone}
      onKeyDown={(event) => {
        if (event.key === "Escape" || event.key === "Tab") {
          event.preventDefault();
          event.currentTarget.blur();
        }
      }}
    />
  );
}

export function SlideElementLayer({
  elements, selectedId, selectedIds, editable, presenting, scale,
  editingTextId, editingCell, marquee, onSelect, onToggleSelect, onChange, onChangeTableCell,
  onCommit, onSetEditingTextId, onSetEditingCell, beginMove, beginResize, beginRotate,
  onPointerMove, onPointerUp, marqueeMoved, onContextMenu,
}: SlideElementLayerProps) {
  return (
    <>
      {elements.map((element) => {
        const isSelected = !presenting && element.id === selectedId;
        const isCoSelected = !presenting
          && !isSelected
          && (selectedIds?.includes(element.id) ?? false);
        const isEditingText = editable
          && element.type === "text"
          && element.id === editingTextId;
        const isEditingCell = editable
          && element.type === "table"
          && editingCell?.elementId === element.id;
        const isLine = element.type === "line";

        return (
          <div
            key={element.id}
            data-element-box
            className="absolute"
            style={{
              left: element.x,
              top: element.y,
              width: element.w,
              height: element.h,
              transform: `rotate(${element.rotation}deg)`,
              opacity: element.opacity ?? 1,
              filter: element.shadow
                ? `drop-shadow(${element.shadow.offsetX}px ${element.shadow.offsetY}px ${element.shadow.blur}px ${element.shadow.color})`
                : undefined,
              pointerEvents: isLine && !presenting ? "none" : undefined,
              cursor: presenting || !editable
                ? "default"
                : element.locked ? "default"
                : isEditingText ? "text" : "move",
              outline: isSelected
                ? element.locked
                  ? `${1.5 / scale}px dashed var(--color-txt-4)`
                  : `${1.5 / scale}px solid var(--color-primary-300)`
                : isCoSelected
                  ? `${1.5 / scale}px dashed var(--color-primary-300)`
                  : undefined,
              outlineOffset: 3 / scale,
              borderRadius: isSelected || isCoSelected ? 3 / scale : undefined,
            } as CSSProperties}
            onPointerDown={(event) => {
              if (presenting || event.button !== 0) return;
              if (!editable || isEditingText) return;
              if (element.locked) return;
              event.stopPropagation();
              if ((event.shiftKey || event.ctrlKey || event.metaKey) && onToggleSelect) {
                onToggleSelect(element.id);
                return;
              }
              const inSelection = (selectedIds?.length ?? 0) > 1
                && (selectedIds?.includes(element.id) ?? false);
              if (!inSelection) onSelect(element.id);
              const group = inSelection
                ? elements.filter((el) => selectedIds?.includes(el.id))
                : [element];
              beginMove(event, element, group);
            }}
            onClick={(event) => {
              if (presenting || !editable || !element.locked || isEditingText) return;
              if (marqueeMoved()) return;
              event.stopPropagation();
              if ((event.shiftKey || event.ctrlKey || event.metaKey) && onToggleSelect) {
                onToggleSelect(element.id);
                return;
              }
              onSelect(element.id);
            }}
            onPointerMove={editable && !presenting ? onPointerMove : undefined}
            onPointerUp={editable && !presenting ? onPointerUp : undefined}
            onPointerCancel={editable && !presenting ? onPointerUp : undefined}
            onDoubleClick={(event) => {
              if (presenting || !editable || element.locked) return;
              if (element.type === "text") {
                event.stopPropagation();
                onSelect(element.id);
                onSetEditingTextId(element.id);
                return;
              }
              if (element.type === "table") {
                event.stopPropagation();
                onSelect(element.id);
                onSetEditingCell({ elementId: element.id, index: cellIndexAt(element, event) });
              }
            }}
            onContextMenu={(event) => onContextMenu(event, element)}
          >
            {isEditingText && element.type === "text" ? (
              <InlineTextEditor
                element={element}
                onChange={(content) => onChange(element.id, { content } as Partial<SlideElement>)}
                onDone={() => {
                  onSetEditingTextId(null);
                  onCommit();
                }}
              />
            ) : (
              <SlideElementView element={element} />
            )}

            {isEditingCell && element.type === "table" ? (
              <InlineTableCellEditor
                element={element}
                cellIndex={editingCell.index}
                onChange={(text) => onChangeTableCell?.(element.id, editingCell.index, text)}
                onDone={() => {
                  onSetEditingCell(null);
                  onCommit();
                }}
              />
            ) : null}

            {isLine && !presenting ? <LineHitArea element={element} /> : null}

            {isSelected && editable && !element.locked && !isEditingText && !marquee ? (
              <>
                {RESIZE_HANDLES.map((handle) => (
                  <div
                    key={handle}
                    role="presentation"
                    onPointerDown={beginResize(handle)}
                    style={{
                      position: "absolute",
                      left: HANDLE_POS[handle].left,
                      top: HANDLE_POS[handle].top,
                      width: 11 / scale,
                      height: 11 / scale,
                      marginLeft: -5.5 / scale,
                      marginTop: -5.5 / scale,
                      background: "#fff",
                      border: `${2 / scale}px solid var(--color-primary-300)`,
                      borderRadius: "50%",
                      boxShadow: `0 ${1 / scale}px ${3 / scale}px rgba(15, 20, 35, 0.28)`,
                      cursor: HANDLE_CURSOR[handle],
                      pointerEvents: "auto",
                    }}
                  />
                ))}
                <div
                  role="presentation"
                  onPointerDown={beginRotate}
                  title="Rotiraj"
                  style={{
                    position: "absolute",
                    left: "50%",
                    top: -28 / scale,
                    width: 14 / scale,
                    height: 14 / scale,
                    marginLeft: -7 / scale,
                    background: "#fff",
                    border: `${2 / scale}px solid var(--color-primary-300)`,
                    borderRadius: "50%",
                    cursor: "grab",
                    pointerEvents: "auto",
                  }}
                />
              </>
            ) : null}
          </div>
        );
      })}
    </>
  );
}
