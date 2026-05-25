import { SessionType, TYPE_COLORS } from "../../../../constants/SessionTypes";

interface TypeBadgeProps {
  type: SessionType;
}

export function TypeBadge({ type }: TypeBadgeProps) {
  const cls = TYPE_COLORS[type] ?? "border border-[var(--color-border-hi)] text-[var(--color-txt-3)]";
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 font-mono text-[9px] tracking-[0.15em] uppercase font-medium ${cls}`}
    >
      {type}
    </span>
  );
}
