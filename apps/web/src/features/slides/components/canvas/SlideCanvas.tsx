import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { DECK_CANVAS_HEIGHT, DECK_CANVAS_WIDTH } from "@tapizlabs/sdk/contracts";
import type { Slide, SlideElement, TextElement } from "../../models";
import { RESIZE_HANDLES, type ResizeHandle } from "../../models/geometry";
import { SlideElementView } from "./SlideElementView";
import { useCanvasInteraction } from "./useCanvasInteraction";
import { docFromText, textFormattingOf, textOf } from "../textElementFormat";

interface SlideCanvasProps {
  slide: Slide | null;
  selectedId: string | null;
  editable: boolean;
  onSelect: (id: string | null) => void;
  onChange: (elementId: string, patch: Partial<SlideElement>) => void;
  onCommit: () => void;
  /** Presentation mode: no chrome, no interaction, fills its container. */
  presenting?: boolean;
}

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
          fontFamily: formatting.fontFamily,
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

/**
 * The slide surface.
 *
 * The canvas is always laid out at exactly DECK_CANVAS_WIDTH x DECK_CANVAS_HEIGHT and then scaled
 * with one CSS transform to fit its container. Every element position stays in deck units, so a
 * deck looks identical at any container size and maps 1:1 onto the PDF export page. The observed
 * `scale` is passed into the interaction hook, which converts pointer deltas back into deck units.
 */
export function SlideCanvas({
  slide, selectedId, editable, onSelect, onChange, onCommit, presenting = false,
}: SlideCanvasProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => {
      const { width, height } = el.getBoundingClientRect();
      if (!width || !height) return;
      setScale(Math.min(width / DECK_CANVAS_WIDTH, height / DECK_CANVAS_HEIGHT));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const {
    beginMove, beginResize, beginRotate, onPointerMove, onPointerUp, guides, dragging,
  } = useCanvasInteraction({ slide, selectedId, editable, scale, onChange, onCommit });

  const handleBackgroundDown = useCallback(() => {
    if (!presenting) {
      setEditingTextId(null);
      onSelect(null);
    }
  }, [onSelect, presenting]);

  // Deselect on Escape — the canvas itself is not focusable, so this listens on the document.
  useEffect(() => {
    if (presenting) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setEditingTextId(null);
        onSelect(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onSelect, presenting]);

  const background = slide?.background;
  const backgroundStyle: React.CSSProperties =
    background?.type === "color" ? { background: background.color } : { background: "#ffffff" };

  const elements = [...(slide?.elements ?? [])].sort((a, b) => a.z - b.z);

  return (
    <div ref={wrapRef} className="relative flex h-full w-full items-center justify-center overflow-hidden">
      <div
        className={presenting ? "" : "slides-editor-canvas shadow-lg ring-1 ring-border/60"}
        style={{
          width: DECK_CANVAS_WIDTH,
          height: DECK_CANVAS_HEIGHT,
          transform: `scale(${scale})`,
          transformOrigin: "center center",
          flex: "0 0 auto",
          position: "relative",
          overflow: "hidden",
          borderRadius: presenting ? 0 : 28,
          ...backgroundStyle,
        }}
        onPointerDown={handleBackgroundDown}
        onPointerMove={editable ? onPointerMove : undefined}
        onPointerUp={editable ? onPointerUp : undefined}
        onPointerCancel={editable ? onPointerUp : undefined}
      >
        {elements.map((element) => {
          const isSelected = !presenting && element.id === selectedId;
          const isEditingText = editable
            && element.type === "text"
            && element.id === editingTextId;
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
                cursor: presenting || !editable
                  ? "default"
                  : element.locked ? "not-allowed"
                  : isEditingText ? "text" : "move",
                outline: isSelected ? "2px solid var(--color-primary-300)" : undefined,
                outlineOffset: 2,
              }}
              onPointerDown={(e) => {
                if (presenting || !editable || element.locked || isEditingText) return;
                e.stopPropagation();
                onSelect(element.id);
                beginMove(e);
              }}
              onDoubleClick={(event) => {
                if (presenting || !editable || element.locked || element.type !== "text") return;
                event.stopPropagation();
                onSelect(element.id);
                setEditingTextId(element.id);
              }}
            >
              {isEditingText && element.type === "text" ? (
                <InlineTextEditor
                  element={element}
                  onChange={(content) => onChange(element.id, { content } as Partial<SlideElement>)}
                  onDone={() => {
                    setEditingTextId(null);
                    onCommit();
                  }}
                />
              ) : (
                <SlideElementView element={element} />
              )}

              {isSelected && editable && !element.locked && !isEditingText ? (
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
                        width: 12 / scale,
                        height: 12 / scale,
                        marginLeft: -6 / scale,
                        marginTop: -6 / scale,
                        background: "var(--color-primary-300)",
                        border: `${1 / scale}px solid #fff`,
                        borderRadius: 2 / scale,
                        cursor: HANDLE_CURSOR[handle],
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
                    }}
                  />
                </>
              ) : null}
            </div>
          );
        })}

        {/* Alignment guides, drawn only while dragging. */}
        {dragging && guides.map((g, i) => (
          <div
            key={i}
            className="pointer-events-none absolute"
            style={
              g.axis === "x"
                ? { left: g.at, top: 0, width: 1 / scale, height: DECK_CANVAS_HEIGHT, background: "var(--color-signal-400, #fc6d26)" }
                : { top: g.at, left: 0, height: 1 / scale, width: DECK_CANVAS_WIDTH, background: "var(--color-signal-400, #fc6d26)" }
            }
          />
        ))}
      </div>
    </div>
  );
}
