import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";

export interface SpacingPreset {
  /** Value written to the element when the row is picked. */
  value: number;
  /** Row text. Already-formatted, so callers control precision and units. */
  label: string;
}

interface SpacingMenuProps {
  icon: React.ReactNode;
  /** Accessible name and tooltip, e.g. "Prored". */
  title: string;
  presets: SpacingPreset[];
  value: number;
  onChange: (value: number) => void;
  /** Opens the precise-entry row; omit to hide it. */
  onOpenCustom?: () => void;
  disabled?: boolean;
}

/**
 * PowerPoint-style spacing control: an icon button that drops a short list of
 * presets plus a "More..." row for exact entry.
 *
 * Replaces the sliders this used to use. A slider forces a drag for a value
 * users almost always want to be exact (1.0, 1.5, double), gave no way to type
 * one, and its label + track made the ribbon taller than the controls beside it.
 */
export function SpacingMenu({
  icon, title, presets, value, onChange, onOpenCustom, disabled,
}: SpacingMenuProps) {
  const { t } = useTranslation("slides");
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // Dismiss on outside pointer-down and on Escape, like the other ribbon popovers.
  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        title={title}
        aria-label={title}
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={disabled}
        className="slides-spacing-trigger disabled:pointer-events-none disabled:opacity-35"
      >
        {icon}
        <Icon.ChevronDown size={12} />
      </button>

      {open ? (
        <div role="menu" className="slides-spacing-menu">
          {presets.map((preset) => {
            const active = Math.abs(preset.value - value) < 0.001;
            return (
              <button
                key={preset.value}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  onChange(preset.value);
                  setOpen(false);
                }}
                className={active ? "is-active" : ""}
              >
                <span className="slides-spacing-menu-check">
                  {active ? <Icon.Check size={13} /> : null}
                </span>
                {preset.label}
              </button>
            );
          })}
          {onOpenCustom ? (
            <>
              <span className="slides-spacing-menu-separator" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onOpenCustom();
                  setOpen(false);
                }}
              >
                <span className="slides-spacing-menu-check" />
                {t("inspector.spacingOptions")}
              </button>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
