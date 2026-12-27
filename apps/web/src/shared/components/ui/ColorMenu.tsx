import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ToolButton } from "./ToolButton";

interface ColorMenuProps {
  title: string;
  /** Colour of the current selection, shown under the glyph. */
  value: string | null;
  colors: string[];
  clearLabel: string;
  glyph: ReactNode;
  onPick: (color: string | null) => void;
}

export function ColorMenu({ title, value, colors, clearLabel, glyph, onPick }: ColorMenuProps) {
  const [at, setAt] = useState<{ top: number; left: number } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const open = at !== null;

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!root.current?.contains(target) && !menu.current?.contains(target)) setAt(null);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setAt(null);
    };
    window.addEventListener("pointerdown", outside);
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("pointerdown", outside);
      window.removeEventListener("keydown", escape);
    };
  }, [open]);

  const pick = (color: string | null) => {
    onPick(color);
    setAt(null);
  };

  // Portalled and placed by the button, so a scrolling toolbar cannot clip it.
  const toggle = () => {
    const rect = root.current?.getBoundingClientRect();
    setAt((shown) => (shown || !rect ? null : { top: rect.bottom + 4, left: Math.max(8, Math.min(rect.left, window.innerWidth - 200)) }));
  };

  return (
    <div ref={root}>
      <ToolButton title={title} onClick={toggle}>
        <span className="flex flex-col items-center gap-0.5 leading-none">
          <span className="font-semibold">{glyph}</span>
          <span className="h-1 w-4 rounded-sm border border-(--tapiz-card-border)" style={value ? { background: value } : undefined} />
        </span>
      </ToolButton>
      {at && createPortal(
        <div ref={menu} style={at} className="fixed z-50 grid w-48 grid-cols-6 gap-1.5 rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) p-2 shadow-(--tapiz-shadow-md)">
          {colors.map((color) => (
            <button
              key={color}
              type="button"
              title={color}
              aria-label={`${title} ${color}`}
              aria-pressed={value === color}
              onClick={() => pick(color)}
              className={`size-6 cursor-pointer rounded-md border ${value === color ? "border-txt-1 ring-2 ring-txt-1/25" : "border-(--tapiz-card-border)"}`}
              style={{ background: color }}
            />
          ))}
          <button type="button" onClick={() => pick(null)} className="col-span-6 mt-1 cursor-pointer rounded-md py-1 text-xs text-txt-2 hover:bg-(--tapiz-hover)">{clearLabel}</button>
        </div>,
        document.fullscreenElement ?? document.body,
      )}
    </div>
  );
}
