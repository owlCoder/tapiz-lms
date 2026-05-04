// Polymorphic button with primary/secondary/danger/ghost variants, loading state, and icon slot.
import { ReactNode } from "react";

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

const variantClasses: Record<Variant, string> = {
  primary: "btn-primary",
  secondary: "btn-secondary",
  danger: "btn-danger",
  ghost: "inline-flex items-center justify-center px-3 py-1.5 gap-1 text-sm font-medium text-gray-500 rounded-lg hover:bg-gray-100 hover:text-gray-700 transition-all duration-150 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed",

  success: "bg-primary-50 text-primary-700 border border-primary-300 hover:bg-primary-100 hover:border-primary-300 active:scale-95 transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 rounded-lg",
  warning: "bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 hover:border-amber-300 active:scale-95 transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 rounded-lg",
  info: "bg-primary-50 text-primary-700 border border-primary-200 hover:bg-primary-100 hover:border-primary-300 active:scale-95 transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 rounded-lg",

  "muted-primary": "bg-primary-300/70 text-primary-700 border border-primary-400/50 hover:bg-primary-400/50 hover:border-primary-400 active:scale-95 transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 rounded-lg shadow-sm",

  "outline-primary": "bg-emerald-500/30 text-emerald-700/80 hover:bg-emerald-500/35 active:scale-95 transition-all duration-150 disabled:opacity-40 disabled: cursor-not-allowed inline-flex items-center justify-center gap-2 rounded-lg shadow-sm",

  "outline-secondary": "border border-gray-300 text-gray-600 hover:bg-gray-50 active:scale-95 transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 rounded-lg",
  "outline-danger": "border border-red-300 text-red-600 hover:bg-red-50 active:scale-95 transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 rounded-lg",
  "outline-success": "border border-emerald-300 text-emerald-700 hover:bg-emerald-50 active:scale-95 transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 rounded-lg",

  link: "text-primary-600 hover:text-primary-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1",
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
      {loading ? <span className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin shrink-0" /> : <span>{icon}</span>}
      {children}
      {!loading && iconRight}
    </button>
  );
}
