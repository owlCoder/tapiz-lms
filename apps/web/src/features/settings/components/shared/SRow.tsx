import { ChevronRight } from "@tapizlabs/ui";

export function SRow({
  icon,
  label,
  desc,
  onClick,
  danger = false,
  right,
  disabled = false,
  pressed,
}: {
  icon: React.ReactNode;
  label: string;
  desc: React.ReactNode;
  onClick?: () => void;
  danger?: boolean;
  right?: React.ReactNode;
  disabled?: boolean;
  pressed?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      aria-pressed={pressed}
      className={`group flex min-h-[5.25rem] w-full items-center gap-3.5 rounded-xl px-4 py-4 text-left transition-[background-color,color] duration-200 ease-out motion-reduce:transition-none focus:outline-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-300 ${
        disabled
          ? "cursor-not-allowed opacity-40"
          : danger
            ? "hover:bg-warn/7"
            : "hover:bg-ink-100"
      }`}
    >
      <div
        className={`grid size-10 shrink-0 place-items-center rounded-xl transition-colors duration-200 ${
          danger
            ? "bg-warn/8 text-warn"
            : "bg-(--tapiz-bg-surface-muted) text-txt-2 group-hover:bg-(--tapiz-bg-surface-muted)"
        }`}
      >
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className={`font-display text-sm font-semibold ${danger ? "text-warn" : "text-txt-1"}`}>
          {label}
        </div>
        <div className="mt-1 text-xs-plus leading-snug text-txt-2">{desc}</div>
      </div>
      <span className="shrink-0 text-txt-4 transition-colors duration-150 group-hover:text-txt-1">
        {right ?? <ChevronRight size={14} />}
      </span>
    </button>
  );
}
