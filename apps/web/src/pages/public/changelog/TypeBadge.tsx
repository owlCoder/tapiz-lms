import type { TypeBadgeProps } from "./types";

export function TypeBadge({ type, label }: TypeBadgeProps) {
  return <span className={`lp-changelog-type lp-changelog-type-${type}`}>{label}</span>;
}
