import { TYPE_COLORS } from "./constants";
import type { TypeBadgeProps } from "./types";

export function TypeBadge({ type, label }: TypeBadgeProps) {
  const color = TYPE_COLORS[type] ?? TYPE_COLORS.new;

  return (
    <span
      className="inline-flex items-center px-1.5 py-0.5 text-[9px] font-black tracking-widest shrink-0"
      style={{ color: color.color, background: color.bg, border: `1px solid ${color.color}30` }}
    >
      {label}
    </span>
  );
}
