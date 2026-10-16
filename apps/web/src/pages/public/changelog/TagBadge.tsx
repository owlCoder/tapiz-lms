import type { TagBadgeProps } from "./types";

export function TagBadge({ label }: TagBadgeProps) {
  return <span className="ip-chip">{label}</span>;
}
