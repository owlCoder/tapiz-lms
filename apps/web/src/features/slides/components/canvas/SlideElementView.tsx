import { memo, useLayoutEffect, useRef, useState } from "react";
import type { SlideElement, TextElement, ShapeElement, LineElement, ImageElement, TableElement } from "../../models";
import { deckFontStack } from "../../templates/deckFonts";
import { useDeckImageUrl } from "./DeckImageContext";

/**
 * Renders one element's visual content, without any selection/interaction chrome — the wrapper in
 * `SlideCanvas` owns positioning, so this component only draws what is inside the box. Splitting it
 * this way keeps the presentation mode and the editor rendering pixel-identical.
 */
interface SlideElementViewProps {
  element: SlideElement;
}

function TextContent({ element }: { element: TextElement }) {
  const align = element.vAlign ?? "top";
  const justify = align === "middle" ? "center" : align === "bottom" ? "flex-end" : "flex-start";
  const isCode = usesMonospacedFont(element.content);
  const contentRef = useRef<HTMLDivElement>(null);
  const [fitScale, setFitScale] = useState(1);
  const effectiveScale = fitScale;

  /*
   * A text box is user-placed and user-sized, so its content can outgrow it —
   * either because the box was resized smaller or because more text was typed
   * than the box was drawn for. Text deliberately clips (`overflow: hidden`
   * below) rather than reflowing the box itself, since a box growing on its
   * own would fight the layout the user just arranged. Instead, measure the
   * content's natural height and scale it down just enough to keep every line
   * visible, in editor and PDF export alike (both render this component).
   * Boxes sized generously enough already keep scale = 1.
   */
  useLayoutEffect(() => {
    const content = contentRef.current;
    const viewport = content?.parentElement;
    if (!content || !viewport) return;

    const fit = () => {
      const available = viewport.clientHeight;
      const natural = content.scrollHeight;
      const next = available > 0 && natural > available
        ? Math.min(1, available / natural)
        : 1;
      setFitScale((current) => Math.abs(current - next) < 0.005 ? current : next);
    };

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [element.content, element.h, element.w, element.lineHeight]);

  return (
    <div className="flex h-full w-full flex-col overflow-hidden" style={{ justifyContent: justify }}>
      <div
        ref={contentRef}
        className={`slides-text-content${isCode ? " slides-code-content" : ""}`}
        style={{
          lineHeight: element.lineHeight,
          letterSpacing: element.letterSpacing === undefined ? undefined : `${element.letterSpacing}px`,
          transform: effectiveScale < 0.995 ? `scale(${effectiveScale})` : undefined,
          transformOrigin: "top left",
          width: effectiveScale < 0.995 ? `${100 / effectiveScale}%` : undefined,
        }}
      >
        {renderTiptap(element.content)}
      </div>
    </div>
  );
}

function usesMonospacedFont(doc: TextElement["content"]): boolean {
  const visit = (nodes: unknown[]): boolean => nodes.some((node) => {
    if (!node || typeof node !== "object") return false;
    const record = node as TiptapNodeLike;
    if ((record.marks ?? []).some((mark) => (
      mark.type === "textStyle"
      && typeof mark.attrs?.fontFamily === "string"
      && /^(Consolas|Courier New|Cascadia Code)$/i.test(mark.attrs.fontFamily)
    ))) return true;
    return Array.isArray(record.content) && visit(record.content);
  });
  return Array.isArray(doc?.content) && visit(doc.content);
}

/**
 * Minimal Tiptap-JSON renderer for the canvas. The editor writes the same node subset the server
 * sanitizer whitelists, so this only needs to cover headings, paragraphs, lists and text marks.
 */
function renderTiptap(doc: TextElement["content"]): React.ReactNode {
  const nodes = Array.isArray(doc?.content) ? doc.content : [];
  return nodes.map((node, i) => renderNode(node as TiptapNodeLike, i));
}

interface TiptapNodeLike {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: { type: string; attrs?: Record<string, unknown> }[];
  content?: unknown[];
}

function renderNode(node: TiptapNodeLike, key: number): React.ReactNode {
  if (!node || typeof node !== "object") return null;

  if (node.type === "text") {
    let out: React.ReactNode = node.text ?? "";
    for (const mark of node.marks ?? []) {
      if (mark.type === "bold") out = <strong key={`b${key}`}>{out}</strong>;
      else if (mark.type === "italic") out = <em key={`i${key}`}>{out}</em>;
      else if (mark.type === "underline") out = <u key={`u${key}`}>{out}</u>;
      else if (mark.type === "textStyle") {
        const style: React.CSSProperties = {};
        if (typeof mark.attrs?.color === "string") style.color = mark.attrs.color;
        if (typeof mark.attrs?.fontSize === "string") style.fontSize = mark.attrs.fontSize;
        // Expand to the full stack so a deck authored on Windows still resolves
        // on macOS/Linux instead of falling back to a default face.
        if (typeof mark.attrs?.fontFamily === "string") {
          style.fontFamily = deckFontStack(mark.attrs.fontFamily);
        }
        out = <span key={`s${key}`} style={style}>{out}</span>;
      }
    }
    return <span key={key}>{out}</span>;
  }

  const children = (node.content ?? []).map((c, i) => renderNode(c as TiptapNodeLike, i));
  const align = typeof node.attrs?.textAlign === "string" ? node.attrs.textAlign : undefined;
  const style = align ? ({ textAlign: align } as React.CSSProperties) : undefined;

  switch (node.type) {
    case "heading": {
      const level = Number(node.attrs?.level ?? 1);
      const Tag = (level === 1 ? "h1" : level === 2 ? "h2" : "h3") as "h1" | "h2" | "h3";
      return <Tag key={key} style={style}>{children}</Tag>;
    }
    case "paragraph":
      return <p key={key} style={style}>{children.length ? children : <br />}</p>;
    case "bulletList":
      return <ul key={key} style={style}>{children}</ul>;
    case "orderedList":
      return <ol key={key} style={style}>{children}</ol>;
    case "listItem":
      return <li key={key}>{children}</li>;
    case "hardBreak":
      return <br key={key} />;
    default:
      return <span key={key}>{children}</span>;
  }
}

function ShapeContent({ element }: { element: ShapeElement }) {
  const fill = element.fill ?? "#3b7fd4";
  const stroke = element.stroke;
  const strokeWidth = element.strokeWidth ?? 0;

  if (element.shape === "ellipse") {
    return (
      <div
        className="h-full w-full"
        style={{
          boxSizing: "border-box",
          background: fill,
          border: stroke ? `${strokeWidth}px solid ${stroke}` : undefined,
          borderRadius: "50%",
        }}
      />
    );
  }
  if (element.shape === "triangle") {
    return (
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full">
        <polygon points="50,0 100,100 0,100" fill={fill} stroke={stroke} strokeWidth={strokeWidth} vectorEffect="non-scaling-stroke" />
      </svg>
    );
  }
  if (element.shape === "arrow") {
    return (
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full">
        <polygon points="0,35 60,35 60,10 100,50 60,90 60,65 0,65" fill={fill} stroke={stroke} strokeWidth={strokeWidth} vectorEffect="non-scaling-stroke" />
      </svg>
    );
  }
  return (
    <div
      className="h-full w-full"
      style={{
        boxSizing: "border-box",
        background: fill,
        border: stroke ? `${strokeWidth}px solid ${stroke}` : undefined,
        borderRadius: element.cornerRadius,
      }}
    />
  );
}

function LineContent({ element }: { element: LineElement }) {
  const stroke = element.stroke ?? "#171321";
  const strokeWidth = element.strokeWidth ?? 4;
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full overflow-visible">
      <defs>
        <marker id={`ah-${element.id}`} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 z" fill={stroke} />
        </marker>
      </defs>
      <line
        x1="0" y1="50" x2="100" y2="50"
        stroke={stroke} strokeWidth={strokeWidth} vectorEffect="non-scaling-stroke"
        markerEnd={element.endArrow ? `url(#ah-${element.id})` : undefined}
        markerStart={element.startArrow ? `url(#ah-${element.id})` : undefined}
      />
    </svg>
  );
}

/**
 * Invisible, fat stroke drawn over a line purely to catch pointer events.
 *
 * A line's box is as wide and tall as its bounding rect, but the visible stroke
 * is a few units thick, so clicking "on" a rotated line usually landed on empty
 * box instead. `SlideCanvas` sets `pointer-events: none` on the line's box so
 * its empty area passes clicks through; this overlay re-enables them on the
 * stroke alone, which makes the clickable region match what you can see.
 *
 * Both the <svg> and the <line> must opt back in: `pointer-events` inherits, so
 * `stroke` on the inner line alone is ignored while the wrapper still says none.
 */
export function LineHitArea({ element }: { element: LineElement }) {
  const strokeWidth = element.strokeWidth ?? 4;
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="absolute inset-0 h-full w-full overflow-visible"
      style={{ pointerEvents: "auto", cursor: element.locked ? "default" : "move" }}
    >
      <line
        x1="0" y1="50" x2="100" y2="50"
        stroke="transparent"
        strokeWidth={Math.max(strokeWidth, 4) + 18}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        style={{ pointerEvents: "stroke" }}
      />
    </svg>
  );
}

/**
 * Images carry a storage file id, never bytes or a URL. The signed URL is resolved through
 * `DeckImageContext` at render time, since signed URLs expire and must not be persisted in the
 * deck. While unresolved (or if resolution failed) the labelled placeholder is shown, so the
 * geometry stays visible and layout work is never blocked on the network.
 */
function ImageContent({ element }: { element: ImageElement }) {
  const url = useDeckImageUrl(element.fileId);

  if (!url) {
    return (
      <div className="flex h-full w-full items-center justify-center rounded-sm border border-dashed border-border bg-ink-300/40 text-txt-4">
        <span className="px-2 text-center text-xs">{element.alt || "Slika"}</span>
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={element.alt ?? ""}
      // `draggable=false` so dragging the element moves it on the canvas instead of starting the
      // browser's native image drag.
      draggable={false}
      className="h-full w-full select-none"
      // `borderRadius` on the <img> itself clips the bitmap, so it works for both
      // `fit` modes without needing a wrapper element.
      style={{ objectFit: element.fit ?? "contain", borderRadius: element.cornerRadius }}
    />
  );
}

/**
 * Grid of rich-text cells, laid out with a real `<table>` so cell heights equalize per row for
 * free. Column widths come from the element's relative weights, normalized here rather than
 * stored as percentages so resizing the element never has to rewrite them.
 *
 * Cell content goes through the same `renderNode` walker as a text element, so marks and
 * alignment behave identically inside a table and outside it.
 */
function TableContent({ element }: { element: TableElement }) {
  const { rows, columns, cells, headerRow, borderColor, borderWidth, cellPadding } = element;
  const border = `${borderWidth ?? 2}px solid ${borderColor ?? "#d1d0d3"}`;
  const padding = cellPadding ?? 12;

  const weights = element.columnWidths?.length === columns
    ? element.columnWidths
    : Array.from({ length: columns }, () => 1);
  const totalWeight = weights.reduce((sum, w) => sum + w, 0) || columns;

  return (
    <table
      data-density-fixed
      className="h-full w-full select-none"
      style={{ borderCollapse: "collapse", tableLayout: "fixed" }}
    >
      <colgroup>
        {weights.map((weight, index) => (
          <col key={index} style={{ width: `${(weight / totalWeight) * 100}%` }} />
        ))}
      </colgroup>
      <tbody>
        {Array.from({ length: rows }, (_, row) => (
          <tr key={row}>
            {Array.from({ length: columns }, (_, column) => {
              // Row-major indexing, matching the model's documented invariant. A cell missing
              // despite the schema's length check renders empty rather than throwing.
              const cell = cells[row * columns + column];
              const isHeader = headerRow && row === 0;
              return (
                <td
                  key={column}
                  style={{
                    border,
                    padding,
                    background: cell?.fill,
                    fontWeight: isHeader ? 700 : undefined,
                    verticalAlign: "middle",
                    overflow: "hidden",
                  }}
                >
                  {(cell?.content?.content ?? []).map((node, index) =>
                    renderNode(node as TiptapNodeLike, index))}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export const SlideElementView = memo(function SlideElementView({ element }: SlideElementViewProps) {
  switch (element.type) {
    case "text":  return <TextContent element={element} />;
    case "shape": return <ShapeContent element={element} />;
    case "line":  return <LineContent element={element} />;
    case "image": return <ImageContent element={element} />;
    case "table": return <TableContent element={element} />;
    default:      return null;
  }
});
