// Table column header with ascending/descending sort toggle.
import { ReactNode } from "react";

type SortKey = "student" | "index" | "count" | "ratio" | "status";
type SortDir = "asc" | "desc";

export function SortableHeader({
  sortKey,
  sortDir,
  columnKey,
  onToggle,
  children,
}: {
  sortKey: SortKey;
  sortDir: SortDir;
  columnKey: SortKey;
  onToggle: (key: SortKey) => void;
  children: ReactNode;
}) {
  return (
    <th
      className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider cursor-pointer select-none hover:text-gray-600"
      onClick={() => onToggle(columnKey)}
    >
      {children} {sortKey === columnKey ? (sortDir === "desc" ? "↓" : "↑") : ""}
    </th>
  );
}
