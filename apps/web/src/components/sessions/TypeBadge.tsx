import { SessionType, TYPE_COLORS } from "../../constants/SessionTypes";

interface TypeBadgeProps {
  type: SessionType;
}

export function TypeBadge({ type }: TypeBadgeProps) {
  const cls = TYPE_COLORS[type] ?? "bg-gray-100 text-gray-600";
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium ${cls}`}
    >
      {type}
    </span>
  );
}