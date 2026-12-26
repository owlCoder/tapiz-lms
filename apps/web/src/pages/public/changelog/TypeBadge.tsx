import type { TypeBadgeProps } from "./types";

export function TypeBadge({ type, label }: TypeBadgeProps) {
  return <span className={`log-type is-${type}`}>{label}</span>;
}
