import { ChevronRight } from "@tapizlabs/ui";

export function SSwitchIndicator({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`relative block h-6 w-11 shrink-0 rounded-full border transition-colors ${
        checked
          ? "border-primary-300/55 bg-primary-300/85"
          : "border-border-hi bg-ink-400"
      }`}
    >
      <span
        className={`absolute top-0.5 block size-5 rounded-full bg-white shadow-sm transition-transform ${
          checked ? "translate-x-5" : "translate-x-0.5"
        }`}
      />
    </span>
  );
}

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
      className={`group flex min-h-16 w-full items-center gap-3 rounded-xl border border-border/55 bg-ink-100/48 p-3.5 text-left transition-all duration-150 ${
        disabled
          ? "cursor-not-allowed opacity-40"
          : danger
            ? "hover:border-warn/35 hover:bg-warn/5"
            : "hover:border-primary-300/28 hover:bg-ink-300/65"
      }`}
    >
      <div
        className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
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
        <div className="mt-0.5 text-xs-plus leading-snug text-txt-3">{desc}</div>
      </div>
      <span className="shrink-0 text-txt-4 transition-colors group-hover:text-txt-2">
        {right ?? <ChevronRight size={14} />}
      </span>
    </button>
  );
}
