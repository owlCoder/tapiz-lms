import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Input, Slider } from "@tapizlabs/ui";
import type { DeckSaveStatus } from "../../../hooks";
import type { ElementAlign } from "../../editor/useDeckEditorManager";
import type { TextFormatting } from "../../editor/textElementFormat";
import { DECK_TEMPLATES } from "../../../templates/deckTemplates";

export function AlignGlyphFor({ edge, size = 15 }: { edge: ElementAlign; size?: number }) {
  const vertical = edge === "top" || edge === "centerY" || edge === "bottom";
  const rule = { left: 3, centerX: 12, right: 21, top: 3, centerY: 12, bottom: 21 }[edge];
  const bars = [
    { thickness: 5, length: 13 },
    { thickness: 5, length: 8 },
  ];

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden>
      {vertical
        ? <line x1="2" y1={rule} x2="22" y2={rule} />
        : <line x1={rule} y1="2" x2={rule} y2="22" />}
      {bars.map(({ thickness, length }, index) => {
        const cross = index === 0 ? 6 : 13.5;
        const start = edge === "centerX" || edge === "centerY"
          ? rule - length / 2
          : edge === "right" || edge === "bottom"
            ? rule - length
            : rule;
        return vertical
          ? <rect key={index} x={cross} y={start} width={thickness} height={length} rx="1" fill="currentColor" stroke="none" />
          : <rect key={index} x={start} y={cross} width={length} height={thickness} rx="1" fill="currentColor" stroke="none" />;
      })}
    </svg>
  );
}

export function TableGlyph({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="4" y="5" width="16" height="14" rx="1" />
      <path d="M4 10h16M4 14.5h16M10 5v14M15 5v14" />
    </svg>
  );
}

export function DistributeGlyph({ axis, size = 15 }: { axis: "horizontal" | "vertical"; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden>
      {axis === "horizontal" ? (
        <>
          <line x1="3" y1="2" x2="3" y2="22" />
          <line x1="21" y1="2" x2="21" y2="22" />
          <rect x="9.5" y="7" width="5" height="10" rx="1" fill="currentColor" stroke="none" />
        </>
      ) : (
        <>
          <line x1="2" y1="3" x2="22" y2="3" />
          <line x1="2" y1="21" x2="22" y2="21" />
          <rect x="7" y="9.5" width="10" height="5" rx="1" fill="currentColor" stroke="none" />
        </>
      )}
    </svg>
  );
}

export function ToolButton({
  onClick, title, disabled, active, children,
}: {
  onClick: () => void;
  title: string;
  disabled?: boolean;
  active?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      disabled={disabled}
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-txt-2 transition-colors disabled:pointer-events-none disabled:opacity-35 ${
        active
          ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1"
          : "border-transparent hover:bg-ink-300 hover:text-txt-1"
      }`}
    >
      {children}
    </button>
  );
}

export function RibbonAction({
  icon, label, onClick, disabled, danger = false,
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex h-8 items-center gap-2 rounded-lg px-2.5 text-xs font-medium transition-colors disabled:pointer-events-none disabled:opacity-35 ${
        danger
          ? "text-signal-400 hover:bg-signal-400/10"
          : "text-txt-2 hover:bg-ink-300 hover:text-txt-1"
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

export function RibbonGroup({
  label, children, className = "",
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`slides-ribbon-group ${className}`}>
      <div className="slides-ribbon-group-content">{children}</div>
      <span className="slides-ribbon-group-label">{label}</span>
    </section>
  );
}

export function ReviewCommand({
  icon, label, description, onClick, disabled,
}: {
  icon: ReactNode;
  label: string;
  description: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="slides-review-command disabled:pointer-events-none disabled:opacity-50"
    >
      <span className="slides-review-command-icon">{icon}</span>
      <span>
        <strong>{label}</strong>
        <small>{description}</small>
      </span>
    </button>
  );
}

export function SaveIndicator({ status }: { status: DeckSaveStatus }) {
  const { t } = useTranslation("slides");
  const map: Record<DeckSaveStatus, { label: string; className: string }> = {
    saved: { label: t("save.saved"), className: "text-txt-4" },
    saving: { label: t("save.saving"), className: "text-txt-3" },
    dirty: { label: t("save.dirty"), className: "text-txt-3" },
    conflict: { label: t("save.conflict"), className: "text-signal-400" },
  };
  const current = map[status];
  return <span className={`text-2xs ${current.className}`}>{current.label}</span>;
}

export function AlignGlyph({ align }: { align: TextFormatting["align"] }) {
  const widths = align === "center" ? ["70%", "100%", "70%"]
    : align === "right" ? ["70%", "100%", "82%"]
    : ["70%", "100%", "82%"];
  return (
    <span className={`flex w-4 flex-col gap-0.5 ${align === "center" ? "items-center" : align === "right" ? "items-end" : "items-start"}`}>
      {widths.map((width, index) => (
        <span key={index} className="h-px bg-current" style={{ width }} />
      ))}
    </span>
  );
}

export function MetricInput({
  label, value, onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="grid min-w-29 grid-cols-[18px_1fr] items-center gap-1.5 text-2xs font-semibold text-txt-4">
      <span className="text-center">{label}</span>
      <span className="relative">
        <Input
          type="number"
          value={Math.round(value)}
          onChange={(event) => onChange(Number(event.target.value))}
          className="h-8 w-full px-2 pr-7 text-xs tabular-nums"
        />
        <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 font-mono text-3xs text-txt-4">
          px
        </span>
      </span>
    </label>
  );
}

export function CompactSlider({
  label, value, valueLabel, min, max, step = 1, onChange,
}: {
  label: string;
  value: number;
  valueLabel: string;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  return (
    <Slider
      label={label}
      valueLabel={valueLabel}
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(event) => onChange(Number(event.target.value))}
      className="slides-compact-slider"
    />
  );
}

export function ThemePreview({
  themeId, active, onClick,
}: {
  themeId: string;
  active: boolean;
  onClick: () => void;
}) {
  const theme = DECK_TEMPLATES.find((candidate) => candidate.id === themeId) ?? DECK_TEMPLATES[0];
  return (
    <button
      type="button"
      onClick={onClick}
      title={theme.name}
      aria-label={theme.name}
      aria-pressed={active}
      className={`slides-theme-chip ${active ? "is-active" : ""}`}
    >
      <span>
        {[theme.palette.background, theme.palette.surface, theme.palette.accent, theme.palette.secondary].map((color) => (
          <i key={color} style={{ background: color }} />
        ))}
      </span>
      <small>{theme.name}</small>
    </button>
  );
}
