import { TAG_COLORS } from "./constants";
import type { TagBadgeProps } from "./types";

export function TagBadge({ tag, label }: TagBadgeProps) {
  const color = TAG_COLORS[tag] ?? TAG_COLORS.release;

  return (
    <span
      className="px-2 py-0.5 text-[10px] font-bold tracking-widest font-mono"
      style={{ color: color.color, background: color.bg, border: `1px solid ${color.color}30` }}
    >
      {label}
    </span>
  );
}
