// Column header row for the student stats table.
import { SortKey, SortDir } from "../../../../shared/types/StatsRow";
import { SortableHeader } from "./SortableHeader";

export function StudentTableHeader({
  sortKey,
  sortDir,
  onToggleSort,
}: {
  sortKey: SortKey;
  sortDir: SortDir;
  onToggleSort: (key: SortKey) => void;
}) {
  return (
    <thead className="hidden md:table-header-group">
      <tr className="bg-gray-50 border-b border-gray-100">
        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider w-8">
          #
        </th>

        <SortableHeader
          sortKey={sortKey}
          sortDir={sortDir}
          columnKey="student"
          onToggle={onToggleSort}
        >
          Student
        </SortableHeader>

        <SortableHeader
          sortKey={sortKey}
          sortDir={sortDir}
          columnKey="index"
          onToggle={onToggleSort}
        >
          Indeks
        </SortableHeader>

        <SortableHeader
          sortKey={sortKey}
          sortDir={sortDir}
          columnKey="count"
          onToggle={onToggleSort}
        >
          Prisustvo
        </SortableHeader>

        <SortableHeader
          sortKey={sortKey}
          sortDir={sortDir}
          columnKey="ratio"
          onToggle={onToggleSort}
        >
          %
        </SortableHeader>

        <SortableHeader
          sortKey={sortKey}
          sortDir={sortDir}
          columnKey="status"
          onToggle={onToggleSort}
        >
          Status
        </SortableHeader>
      </tr>
    </thead>
  );
}
