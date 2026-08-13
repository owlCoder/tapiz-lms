import { useEffect, useRef, useState } from "react";
import { ColorSwatchPicker, Input, Popover } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

const TAPIZ_COLORS = [
  { value: "#17162f", label: "Ink", color: "#17162f" },
  { value: "#ffffff", label: "Paper", color: "#ffffff" },
  { value: "#dff7eb", label: "Mint", color: "#dff7eb" },
  { value: "#ebe6ff", label: "Lilac", color: "#ebe6ff" },
  { value: "#6757d9", label: "Violet", color: "#6757d9" },
  { value: "#ffe47a", label: "Sun", color: "#ffe47a" },
  { value: "#ffddd3", label: "Coral", color: "#ffddd3" },
  { value: "#f0645a", label: "Signal", color: "#f0645a" },
  { value: "#247a61", label: "Forest", color: "#247a61" },
  { value: "#2c61b7", label: "Blue", color: "#2c61b7" },
  { value: "#111827", label: "Navy", color: "#111827" },
  { value: "#f7f1e3", label: "Chalk", color: "#f7f1e3" },
];

const HEX_PATTERN = /^#[0-9a-f]{6}$/i;

interface TapizColorPickerProps {
  value: string;
  title: string;
  onChange: (value: string) => void;
}

export function TapizColorPicker({ value, title, onChange }: TapizColorPickerProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value.toUpperCase());
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const closeOnOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("pointerdown", closeOnOutside);
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      window.removeEventListener("pointerdown", closeOnOutside);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  const applyHex = () => {
    const normalized = draft.startsWith("#") ? draft : `#${draft}`;
    if (HEX_PATTERN.test(normalized)) {
      onChange(normalized.toLowerCase());
      setDraft(normalized.toUpperCase());
    } else {
      setDraft(value.toUpperCase());
    }
  };

  return (
    <div ref={rootRef} className="relative shrink-0">
      <Popover
        open={open}
        align="start"
        className="slides-color-picker"
        trigger={(
          <button
            type="button"
            title={title}
            aria-label={title}
            aria-expanded={open}
            onClick={() => {
              if (!open) setDraft(value.toUpperCase());
              setOpen((current) => !current);
            }}
            className="slides-color-trigger"
          >
            <Icon.Palette size={14} />
            <span className="slides-color-trigger-swatch" style={{ background: value }} />
            <Icon.ChevronDown size={11} />
          </button>
        )}
      >
        <div className="w-[286px] p-1">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <strong className="block text-xs font-semibold text-txt-1">{title}</strong>
              <span className="font-mono text-3xs uppercase text-txt-4">{value}</span>
            </div>
            <span
              className="h-9 w-9 rounded-xl border border-border-hi/70 shadow-inner"
              style={{ background: value }}
            />
          </div>

          <ColorSwatchPicker
            options={TAPIZ_COLORS}
            value={value.toLowerCase()}
            onChange={(color) => {
              onChange(color);
              setDraft(color.toUpperCase());
            }}
            className="slides-color-swatches"
          />

          <div className="mt-3 border-t border-border/60 pt-3">
            <label className="mb-1.5 block text-3xs font-semibold uppercase tracking-[0.12em] text-txt-4">
              HEX
            </label>
            <div className="flex gap-2">
              <Input
                value={draft}
                maxLength={7}
                spellCheck={false}
                onChange={(event) => setDraft(event.target.value.toUpperCase())}
                onBlur={applyHex}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    applyHex();
                    setOpen(false);
                  }
                }}
                className="h-9 min-w-0 flex-1 font-mono text-xs uppercase"
                aria-label={`${title} HEX`}
              />
              <button
                type="button"
                onClick={() => {
                  applyHex();
                  setOpen(false);
                }}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary-300/25 bg-primary-300/10 text-primary-300 hover:bg-primary-300/16"
              >
                <Icon.Check size={15} />
              </button>
            </div>
          </div>
        </div>
      </Popover>
    </div>
  );
}
