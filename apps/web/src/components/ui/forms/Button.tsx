import { ReactNode } from "react";
import { Spinner } from "../feedback/Spinner";

type Variant =
  | "primary"
  | "secondary"
  | "danger"
  | "ghost"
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

interface ButtonProps {
  children: ReactNode;
  onClick?: (e: React.MouseEvent) => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  iconRight?: ReactNode;
  className?: string;
  type?: "button" | "submit" | "reset";
  title?: string;
  fullWidth?: boolean;
}

const TOKEN_BASE = "inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-150";

const variantClasses: Record<Variant, string> = {
  primary: "btn-primary",
  secondary: "btn-secondary",
  danger: "btn-danger",

  ghost: `${TOKEN_BASE} px-3 py-1.5 text-sm font-medium border border-transparent
    text-[var(--color-txt-3)] hover:border-[var(--color-primary-300)] hover:text-[var(--color-primary-300)]`,

  success: `${TOKEN_BASE} border border-[var(--color-good)] text-[var(--color-good)]
    bg-transparent hover:bg-[rgba(77,214,163,0.08)]`,

  warning: `${TOKEN_BASE} border border-[var(--color-warn)] text-[var(--color-warn)]
    bg-transparent hover:bg-[rgba(255,122,77,0.08)]`,

  info: `${TOKEN_BASE} border border-[var(--color-primary-300)] text-[var(--color-primary-300)]
    bg-transparent hover:bg-[rgba(94,231,255,0.08)]`,

  "muted-primary": `${TOKEN_BASE} border border-[var(--color-primary-300)] text-[var(--color-primary-300)]
    bg-[rgba(94,231,255,0.06)] hover:bg-[rgba(94,231,255,0.12)]`,

  "outline-primary": `${TOKEN_BASE} border border-[var(--color-primary-300)] text-[var(--color-primary-300)]
    hover:bg-[rgba(94,231,255,0.08)]`,

  "outline-secondary": `${TOKEN_BASE} border border-[var(--color-border-hi)] text-[var(--color-txt-2)]
    hover:border-[var(--color-txt-2)] hover:text-[var(--color-txt-1)]`,

  "outline-danger": `${TOKEN_BASE} border border-[var(--color-warn)] text-[var(--color-warn)]
    hover:bg-[rgba(255,122,77,0.08)]`,

  "outline-success": `${TOKEN_BASE} border border-[var(--color-good)] text-[var(--color-good)]
    hover:bg-[rgba(77,214,163,0.08)]`,

  link: "text-[var(--color-primary-300)] hover:text-[var(--color-primary-400)] disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1",
};

const sizeClasses: Record<Size, string> = {
  xs: "px-2 py-1 text-xs gap-1",
  sm: "px-3 py-1.5 text-xs gap-1.5",
  md: "px-4 py-2 text-sm gap-2",
  lg: "px-5 py-2.5 text-sm gap-2",
  xl: "px-6 py-3 text-base gap-2.5",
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
  className = "",
  type = "button",
  title,
  fullWidth,
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const isLink = variant === "link";
  const shouldApplySize = !isLink && variant !== "ghost";

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      title={title}
      className={[
        variantClasses[variant],
        shouldApplySize ? sizeClasses[size] : "",
        fullWidth ? "w-full" : "",
        className,
      ].filter(Boolean).join(" ")}
    >
      {loading
        ? <Spinner color={`${variant === "primary" ? "text-black" : "text-[var(--color-txt-2)]"}`} />
        : <span>{icon}</span>}
      {children}
      {!loading && iconRight}
    </button>
  );
}
