import type { BaseProps } from "../../types";
import { createElement, isValidElement } from "react";
import type { ComponentType, MouseEvent, ReactNode } from "react";
import { Spinner } from "../feedback/Spinner";

type Variant =
  | "primary"
  | "secondary"
  | "inverse"
  | "danger"
  | "ghost"
  | "ghost-danger"
  | "success"
  | "warning"
  | "info"
  | "muted-primary"
  | "outline-primary"
  | "outline-secondary"
  | "outline-danger"
  | "outline-success"
  | "link";

type Size = "xs" | "sm" | "md" | "lg" | "xl";

export interface ButtonProps extends BaseProps {
  children?: ReactNode;
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: Variant;
  size?: Size;
  icon?: ButtonIcon;
  iconRight?: ButtonIcon;
  /** Renders a square, icon-only button (no text label) — pass `title` for accessibility. */
  iconOnly?: boolean;

  type?: "button" | "submit" | "reset";
  title?: string;
  /** Accessible name for a button whose content is only an icon. */
  "aria-label"?: string;
  fullWidth?: boolean;
}

type ButtonIcon = ReactNode | ComponentType<{
  size?: number | string;
  strokeWidth?: number;
  className?: string;
}>;

const TOKEN_BASE = "inline-flex items-center justify-center gap-2 rounded-(--tapiz-radius-control) border font-semibold cursor-pointer transition-[color,background-color,border-color,box-shadow,transform] duration-200 ease-editorial active:scale-[0.98] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary-300/30 disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100";

// Tinted variants share one recipe: a soft fill of the tone, a hairline border of the same tone,
// full-strength text. Class names are written out in full so Tailwind can find them.
const TINT_GOOD = `${TOKEN_BASE} border-good/25 bg-good/8 text-good hover:border-good/45 hover:bg-good/14`;
const TINT_WARN = `${TOKEN_BASE} border-warn/25 bg-warn/8 text-warn hover:border-warn/45 hover:bg-warn/14`;
const TINT_ACCENT = `${TOKEN_BASE} border-primary-300/25 bg-primary-300/8 text-primary-300 hover:border-primary-300/45 hover:bg-primary-300/14`;

const variantClasses: Record<Variant, string> = {
  primary: "btn-primary gap-2 active:scale-[0.98]",
  secondary: "btn-secondary gap-2",
  // The one dark button of a page, for the action that is not the accent one.
  inverse: `${TOKEN_BASE} border-txt-1 bg-txt-1 text-ink-200 hover:opacity-90`,
  danger: "btn-danger gap-2",

  ghost: `${TOKEN_BASE} border-transparent bg-transparent text-txt-2 hover:bg-(--tapiz-bg-surface-muted) hover:text-txt-1`,
  // Repeated destructive row actions (one per table row): neutral at rest so a column of them
  // does not turn the table red, the warn tone appears on hover/focus.
  "ghost-danger": `${TOKEN_BASE} border-(--tapiz-card-border) bg-transparent text-txt-3 hover:border-warn/40 hover:bg-warn/10 hover:text-warn focus-visible:text-warn`,

  success: TINT_GOOD,
  warning: TINT_WARN,
  info: TINT_ACCENT,
  "muted-primary": TINT_ACCENT,
  "outline-primary": `${TOKEN_BASE} border-primary-300/35 bg-transparent text-primary-300 hover:bg-primary-300/10`,
  "outline-secondary": `${TOKEN_BASE} border-(--tapiz-card-border) bg-(--tapiz-btn-secondary-bg) text-txt-2 shadow-(--tapiz-btn-shadow) hover:border-(--tapiz-border-strong) hover:bg-(--tapiz-btn-secondary-bg-hover) hover:text-txt-1`,
  "outline-danger": TINT_WARN,
  "outline-success": TINT_GOOD,

  link: "text-primary-300 hover:text-primary-400 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1",
};

const sizeClasses: Record<Size, string> = {
  xs: "h-7 px-2 py-0 text-xs gap-1",
  sm: "h-9 px-3 py-0 text-xs gap-1.5",
  md: "h-10 px-4 py-0 text-sm gap-2",
  lg: "h-11 px-5 py-0 text-sm gap-2",
  xl: "h-12 px-6 py-0 text-base gap-2.5",
};

const iconOnlySizeClasses: Record<Size, string> = {
  xs: "h-7 w-7 p-0",
  sm: "h-9 w-9 p-0",
  md: "h-10 w-10 p-0",
  lg: "h-11 w-11 p-0",
  xl: "h-12 w-12 p-0",
};

export function Button({
  children,
  onClick,
  disabled,
  loading,
  variant = "primary",
  size = "md",
  icon,
  iconRight,
  iconOnly = false,
  className = "",
  type = "button",
  title,
  "aria-label": ariaLabel,
  fullWidth,
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const isLink = variant === "link";
  const shouldApplySize = !isLink;
  const renderedIcon = renderIcon(icon);
  const renderedIconRight = renderIcon(iconRight);

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      title={title}
      aria-label={ariaLabel ?? (iconOnly ? title : undefined)}
      className={[
        variantClasses[variant],
        shouldApplySize ? (iconOnly ? iconOnlySizeClasses[size] : sizeClasses[size]) : "",
        fullWidth && !iconOnly ? "w-full" : "",
        className,
      ].filter(Boolean).join(" ")}
    >
      {loading
        ? <Spinner color={variant === "primary" ? "text-black" : "text-txt-2"} />
        : renderedIcon ? <span>{renderedIcon}</span> : null}
      {!iconOnly && children}
      {!loading && renderedIconRight}
    </button>
  );
}

function renderIcon(icon?: ButtonIcon) {
  if (!icon) return null;
  if (isValidElement(icon)) return icon;
  if (typeof icon === "function") {
    return createElement(icon, { size: 14, strokeWidth: 1.75 });
  }
  return icon;
}
