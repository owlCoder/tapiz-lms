import { useState } from "react";
import { createPortal } from "react-dom";

const MAX = 8;

interface Props {
  /** Viewport coordinates (px) of the top-left where the grid should appear. */
  anchor: { top: number; left: number };
  onPick: (rows: number, cols: number) => void;
  onClose: () => void;
  /**
   * Renders the "R x C" caption. Passed in rather than translated here so the picker stays
   * namespace-agnostic — Docs and Slides each own their own i18n namespace.
   */
  formatSize: (rows: number, cols: number) => string;
}

/**
 * Word/Docs-style hover grid for choosing table dimensions before insert. Hovering a cell previews
 * the rows × cols selection; clicking confirms. Up to 8×8 from the grid (covers the common cases).
 * Rendered in a portal so a scrolling container cannot clip it.
 */
export function TableSizePicker({ anchor, onPick, onClose, formatSize }: Props) {
  const [hover, setHover] = useState<{ r: number; c: number }>({ r: 1, c: 1 });

  return createPortal(
    <div
      className="fixed z-50 rounded-md border border-border-hi bg-ink-300 p-2 shadow-lg"
      style={{ top: anchor.top, left: anchor.left }}
      onMouseLeave={onClose}
    >
      <div className="grid gap-0.5" style={{ gridTemplateColumns: `repeat(${MAX}, 16px)` }}>
        {Array.from({ length: MAX * MAX }).map((_, i) => {
          const r = Math.floor(i / MAX) + 1;
          const c = (i % MAX) + 1;
          const active = r <= hover.r && c <= hover.c;
          return (
            <button
              key={i}
              type="button"
              onMouseEnter={() => setHover({ r, c })}
              onClick={() => onPick(hover.r, hover.c)}
              className={`h-4 w-4 rounded-sm border border-border-hi ${active ? "bg-(--tapiz-selected)" : "bg-ink-100"}`}
            />
          );
        })}
      </div>
      <p className="mt-1.5 text-center text-xs text-txt-3">{formatSize(hover.r, hover.c)}</p>
    </div>,
    // Full screen shows only its own element, so a picker on the body would be invisible there.
    document.fullscreenElement ?? document.body,
  );
}
