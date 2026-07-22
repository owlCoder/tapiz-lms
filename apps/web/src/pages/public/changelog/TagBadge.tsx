import type { TagBadgeProps } from "./types";

export function TagBadge({ label }: TagBadgeProps) {
  return <span className="lp-changelog-tag">{label}</span>;
}
