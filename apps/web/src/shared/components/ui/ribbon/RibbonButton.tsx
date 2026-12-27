import type { ReactNode } from "react";

interface RibbonButtonProps {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  /** `large` stacks the icon over the label, `small` puts them in a line, `icon` shows the icon alone. */
  size?: "large" | "small" | "icon";
  /** For a command that switches something on and off. */
  active?: boolean;
  disabled?: boolean;
  danger?: boolean;
  title?: string;
}

const SHAPE = {
  large: "h-14 min-w-13 flex-col justify-center gap-1 px-1.5 text-2xs",
  small: "h-7 justify-start gap-2 px-2 text-xs",
  icon: "size-7 justify-center",
};

export function RibbonButton({ icon, label, onClick, size = "large", active, disabled, danger, title }: RibbonButtonProps) {
  const tone = active
    ? "border-(--tapiz-accent) bg-(--tapiz-accent-soft) text-txt-1"
    : danger
      ? "border-transparent text-warn hover:bg-warn/10"
      : "border-transparent text-txt-2 hover:bg-(--tapiz-hover) hover:text-txt-1";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title ?? label}
      aria-label={size === "icon" ? label : undefined}
      aria-pressed={active}
      className={`flex shrink-0 cursor-pointer items-center rounded-md border font-medium whitespace-nowrap disabled:pointer-events-none disabled:opacity-35 ${SHAPE[size]} ${tone}`}
    >
      <span aria-hidden="true" className="shrink-0">{icon}</span>
      {size === "icon" ? null : <span>{label}</span>}
    </button>
  );
}
