import type { TagBadgeProps } from "./types";

export function TagBadge({ label }: TagBadgeProps) {
  return <span className="log-tag">{label}</span>;
}
