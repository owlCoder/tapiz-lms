import { ChevronRight } from "@tapizlabs/ui";

export function SRow({
  icon,
  label,
  desc,
  onClick,
  danger = false,
  right,
  disabled = false,
}: {
  icon: React.ReactNode;
  label: string;
  desc: React.ReactNode;
  onClick?: () => void;
  danger?: boolean;
  right?: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      className={`group flex w-full items-center gap-3 rounded-xl border border-border bg-ink-300/40 p-3 text-left transition-colors duration-150 ${
        disabled
          ? "cursor-not-allowed opacity-40"
          : danger
            ? "hover:border-warn/40 hover:bg-warn/5"
            : "hover:border-primary-300/40 hover:bg-ink-300"
      }`}
    >
      <div
        className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${
          danger
            ? "bg-warn/10 text-warn ring-1 ring-inset ring-warn/25"
            : "bg-primary-300/10 text-primary-300 ring-1 ring-inset ring-primary-300/20"
        }`}
      >
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className={`font-display text-sm font-semibold ${danger ? "text-warn" : "text-txt-1"}`}>
          {label}
        </div>
        <div className="mt-0.5 text-[13px] leading-snug text-txt-3">{desc}</div>
      </div>
      <span className="shrink-0 text-txt-4 transition-colors group-hover:text-txt-2">
        {right ?? <ChevronRight size={14} />}
      </span>
    </button>
  );
}
