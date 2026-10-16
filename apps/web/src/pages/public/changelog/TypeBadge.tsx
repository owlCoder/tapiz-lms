import type { TypeBadgeProps } from "./types";

export function TypeBadge({ type, label }: TypeBadgeProps) {
  return <span className={`ip-type ip-type-${type}`}>{label}</span>;
}
