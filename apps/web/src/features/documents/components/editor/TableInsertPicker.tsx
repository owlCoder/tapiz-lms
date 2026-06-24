import { useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

const MAX = 8;

interface Props {
  /** Viewport coordinates (px) of the top-left where the grid should appear. */
  anchor: { top: number; left: number };
  onPick: (rows: number, cols: number) => void;
  onClose: () => void;
}

/**
 * Word/Docs-style hover grid for choosing table dimensions before insert. Hovering a cell previews
 * the rows × cols selection; clicking confirms. Up to 8×8 from the grid (covers the common cases).
 * Rendered in a portal so the ribbon's horizontal scroll container cannot clip it.
 */
export function TableInsertPicker({ anchor, onPick, onClose }: Props) {
  const { t } = useTranslation("documents");
  const [hover, setHover] = useState<{ r: number; c: number }>({ r: 1, c: 1 });

  return createPortal(
    <div
      className="fixed z-50 p-2 rounded shadow-lg"
      style={{ top: anchor.top, left: anchor.left, background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}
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
              className="w-4 h-4 rounded-sm"
              style={{
                background: active ? "var(--color-primary-300)" : "var(--color-ink-100)",
                border: "1px solid var(--color-border-hi)",
              }}
            />
          );
        })}
      </div>
      <p className="mt-1.5 text-xs text-center" style={{ color: "var(--color-txt-3)" }}>
        {t("editor.tableSize", { rows: hover.r, cols: hover.c })}
      </p>
    </div>,
    document.body,
  );
}
