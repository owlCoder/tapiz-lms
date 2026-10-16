import * as Icon from "@tapizlabs/ui";
import { Select } from "@tapizlabs/ui";

/* ── Building blocks ─────────────────────────────────────────────────────── */

export interface ToolbarButtonProps {
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  title: string;
  children: React.ReactNode;
}

/** Compact ribbon command with a larger interaction target than the icon itself. */
export function ToolbarButton({ active, disabled, onClick, title, children }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={`flex h-7 w-7 min-w-7 items-center justify-center rounded-lg border text-xs font-medium transition-colors ${
        disabled
          ? "border-transparent text-txt-4"
          : active
            ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1"
            : "border-transparent text-txt-2 hover:bg-ink-300/90"
      }`}
    >
      {children}
    </button>
  );
}

/** Prominent command used as the visual anchor of a ribbon group. */
export function LargeToolbarButton({
  active,
  disabled,
  onClick,
  title,
  label,
  children,
  buttonRef,
}: ToolbarButtonProps & {
  label: string;
  buttonRef?: React.Ref<HTMLButtonElement>;
}) {
  return (
    <button
      ref={buttonRef}
      type="button"
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={`flex h-14 min-w-14 flex-col items-center justify-center gap-1 rounded-xl border px-2 text-txt-1 transition-colors ${
        disabled
          ? "cursor-not-allowed border-border/40 bg-ink-300/45 opacity-60"
          : active
            ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1"
            : "border-border/55 bg-ink-300/80 hover:bg-ink-400"
      }`}
    >
      <span className="inline-flex h-6 items-center justify-center">{children}</span>
      <span className="max-w-22 truncate text-[0.5625rem] leading-none">{label}</span>
    </button>
  );
}

/** Secondary ribbon command with a readable label, for actions that were too terse as bare icons. */
export function RibbonActionButton({
  active,
  disabled,
  onClick,
  title,
  label,
  children,
}: ToolbarButtonProps & { label: string }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={`flex h-7 items-center gap-1.5 rounded-lg border px-2 text-3xs font-medium transition-colors ${
        disabled
          ? "cursor-not-allowed border-transparent text-txt-4"
          : active
            ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1"
            : "border-transparent text-txt-2 hover:bg-ink-300/90"
      }`}
    >
      <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center">{children}</span>
      <span className="whitespace-nowrap">{label}</span>
    </button>
  );
}

/** A vertical group: top rows of controls + centered group label. */
export function RibbonGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex shrink-0 flex-col justify-between px-2.5 py-1">
      <div className="flex flex-1 flex-col justify-center gap-1">{children}</div>
      <div className="pt-1 text-center text-3xs font-semibold uppercase tracking-[0.08em] text-txt-4">
        {label}
      </div>
    </div>
  );
}

export function RibbonSeparator() {
  return <div className="mx-1 w-px self-stretch bg-border/60" />;
}

export function Row({ children }: { children: React.ReactNode }) {
  return <div className="flex items-center gap-0.5">{children}</div>;
}

/* ── Icons (lucide-style: 24-grid, fill none, currentColor) ──────────────── */

type IconProps = { size?: number };
function svg(size: number, children: React.ReactNode) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}

export const ScissorsIcon = ({ size = 15 }: IconProps) => svg(size, <><circle cx="6" cy="6" r="2.4" /><circle cx="6" cy="18" r="2.4" /><path d="M20 4 8.1 16M14.5 14.5 20 20M8 7.7l6 6.3" /></>);
export const PaintbrushIcon = ({ size = 15 }: IconProps) => svg(size, <><path d="M14.5 3.5 20.5 9.5 12 18l-3-3 8.5-8.5" /><path d="M9 15c-1.7.3-2.7 1.3-3 3.5C8 18.2 9 17.2 9 15Z" /></>);
export const PilcrowIcon = ({ size = 15 }: IconProps) => svg(size, <path d="M13 4v16M17 4v16M17 4H9.5a4.5 4.5 0 0 0 0 9H13" />);
export const ListBulletIcon = ({ size = 15 }: IconProps) => svg(size, <><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4.5" cy="6" r="1" fill="currentColor" stroke="none" /><circle cx="4.5" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="4.5" cy="18" r="1" fill="currentColor" stroke="none" /></>);
export const ListOrderedIcon = ({ size = 15 }: IconProps) => svg(size, <><path d="M10 6h10M10 12h10M10 18h10M4 4.5 5 4v3.5M3.5 7.5h1.8" /><path d="M3.5 14.5c0-.8.6-1.2 1.2-1.2s1.1.4 1.1 1.1c0 1.1-2.3 1.4-2.3 2.9h2.4" strokeWidth="1.4" /></>);
export const QuoteIcon = ({ size = 15 }: IconProps) => svg(size, <path d="M9 7c-2 .8-3 2.4-3 4.7V17h5v-5H7.5c0-1.5.6-2.4 1.8-3L9 7Zm9 0c-2 .8-3 2.4-3 4.7V17h5v-5h-2.5c0-1.5.6-2.4 1.8-3L18 7Z" />);
export const AlignLeftIcon = ({ size = 15 }: IconProps) => svg(size, <path d="M4 6h16M4 10h10M4 14h16M4 18h10" />);
export const AlignCenterIcon = ({ size = 15 }: IconProps) => svg(size, <path d="M4 6h16M7 10h10M4 14h16M7 18h10" />);
export const AlignRightIcon = ({ size = 15 }: IconProps) => svg(size, <path d="M4 6h16M10 10h10M4 14h16M10 18h10" />);
export const AlignJustifyIcon = ({ size = 15 }: IconProps) => svg(size, <path d="M4 6h16M4 10h16M4 14h16M4 18h16" />);
export const IndentIncIcon = ({ size = 15 }: IconProps) => svg(size, <path d="M11 6h9M11 12h9M11 18h9M4 9l3 3-3 3" />);
export const IndentDecIcon = ({ size = 15 }: IconProps) => svg(size, <path d="M11 6h9M11 12h9M11 18h9M7 9l-3 3 3 3" />);
export const RuleIcon = ({ size = 15 }: IconProps) => svg(size, <path d="M4 12h16" />);
export const TableIcon = ({ size = 15 }: IconProps) => svg(size, <><rect x="4" y="5" width="16" height="14" rx="1" /><path d="M4 10h16M4 14.5h16M10 5v14M15 5v14" /></>);
export const ImageIcon = ({ size = 15 }: IconProps) => svg(size, <><rect x="4" y="5" width="16" height="14" rx="1.5" /><circle cx="9" cy="10" r="1.4" /><path d="m5 17 4-4 3 3 3-3 4 4" /></>);
export const LinkIcon = ({ size = 15 }: IconProps) => svg(size, <><path d="M10.5 13.5a3.5 3.5 0 0 0 5 0l3-3a3.5 3.5 0 0 0-5-5l-1.5 1.5" /><path d="M13.5 10.5a3.5 3.5 0 0 0-5 0l-3 3a3.5 3.5 0 0 0 5 5l1.5-1.5" /></>);
export const UnlinkIcon = ({ size = 15 }: IconProps) => svg(size, <><path d="M14.5 9.5l2-2a3.5 3.5 0 0 1 5 5l-2 2" /><path d="M9.5 14.5l-2 2a3.5 3.5 0 0 1-5-5l2-2" /><path d="M3 3l18 18" /></>);
export const GrowFontIcon = ({ size = 15 }: IconProps) => svg(size, <><path d="M3 17 7 7l4 10M4.3 14h5.4" /><path d="M17 8v8M13 12h8" strokeWidth="1.5" /></>);
export const ShrinkFontIcon = ({ size = 15 }: IconProps) => svg(size, <><path d="M3 17 7 7l4 10M4.3 14h5.4" /><path d="M13 12h8" strokeWidth="1.5" /></>);

export function CaseGlyph() {
  return <span className="inline-flex items-baseline leading-none"><span className="text-xs-plus">A</span><span className="text-3xs">a</span></span>;
}

/* ── Selects & color ─────────────────────────────────────────────────────── */

export interface ToolbarSelectProps<T extends string> {
  value: T;
  title: string;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
  width?: number;
}

export function ToolbarSelect<T extends string>({ value, title, onChange, options, width = 96 }: ToolbarSelectProps<T>) {
  return (
    <Select
      title={title}
      value={value}
      onChange={(e) => onChange(e.target.value as T)}
      className="h-7 rounded-lg border border-border/65 bg-ink-300 px-2 text-xs text-txt-1 outline-none transition-colors focus:border-txt-1"
      style={{ width }}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </Select>
  );
}

/** Letter glyph with an editable color swatch underneath - Word's font/highlight color split control. */
export function ColorControl({ title, value, glyph, onPick }: { title: string; value: string; glyph: React.ReactNode; onPick: (hex: string) => void }) {
  return (
    <label title={title} className="flex h-7 w-7 cursor-pointer flex-col items-center justify-center rounded-lg text-txt-2 transition-colors hover:bg-ink-300">
      <span className="text-xs-plus font-semibold leading-none">{glyph}</span>
      <span className="mt-0.5 h-1 w-4 rounded-sm" style={{ background: value }} />
      <input type="color" value={value} onChange={(e) => onPick(e.target.value)} className="sr-only" />
    </label>
  );
}

/* ── Clipboard ───────────────────────────────────────────────────────────── */

export function PasteButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      disabled
      title={label}
      className="flex h-14 w-13 flex-col items-center justify-center gap-1 rounded-xl border border-border/55 bg-ink-300/80 text-txt-1"
    >
      <Icon.Clipboard size={20} className="text-txt-3" />
      <span className="text-[0.5625rem] leading-none">{label}</span>
    </button>
  );
}

export function ClipboardActionButton({ title, label, disabled, onClick, children }: {
  title: string; label: string; disabled?: boolean; onClick: () => void; children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={`flex items-center gap-1 rounded-lg px-1.5 py-1 text-3xs leading-none transition-colors ${
        disabled ? "text-txt-4" : "text-txt-2 hover:bg-ink-300"
      }`}
    >
      <span className="inline-flex h-4 w-4 items-center justify-center">{children}</span>
      <span>{label}</span>
    </button>
  );
}
