import type { ReactNode } from "react";

interface ToolButtonProps {
  onClick: () => void;
  title: string;
  disabled?: boolean;
  active?: boolean;
  children: ReactNode;
}

/** Square icon button of an editor's bars. */
export function ToolButton({ onClick, title, disabled, active, children }: ToolButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={disabled}
      className={`flex h-8 min-w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border px-1 text-sm disabled:pointer-events-none disabled:opacity-35 ${
        active
          ? "border-(--tapiz-selected) bg-(--tapiz-selected) text-(--tapiz-selected-fg)"
          : "border-transparent text-txt-2 hover:bg-(--tapiz-hover) hover:text-txt-1"
      }`}
    >
      {children}
    </button>
  );
}
