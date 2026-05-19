// Column header row for the student stats table.
import { SortKey, SortDir } from "../../../../shared/types/StatsRow";
import { SortableHeader } from "./SortableHeader";
import { useNamespace } from "../../../../i18n/useNamespace";

export function StudentTableHeader({
  sortKey,
  sortDir,
  onToggleSort,
}: {
  sortKey: SortKey;
  sortDir: SortDir;
  onToggleSort: (key: SortKey) => void;
}) {
  const { t } = useNamespace('analytics');

  return (
    <thead className="hidden md:table-header-group">
      <tr className="bg-gray-50 border-b border-gray-100">
        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider w-8">
          #
        </th>
        <SortableHeader sortKey={sortKey} sortDir={sortDir} columnKey="student" onToggle={onToggleSort}>
          {t("table.student")}
        </SortableHeader>
        <SortableHeader sortKey={sortKey} sortDir={sortDir} columnKey="index" onToggle={onToggleSort}>
          {t("table.index")}
        </SortableHeader>
        <SortableHeader sortKey={sortKey} sortDir={sortDir} columnKey="count" onToggle={onToggleSort}>
          {t("table.attendance")}
        </SortableHeader>
        <SortableHeader sortKey={sortKey} sortDir={sortDir} columnKey="ratio" onToggle={onToggleSort}>
          {t("table.percent")}
        </SortableHeader>
        <SortableHeader sortKey={sortKey} sortDir={sortDir} columnKey="status" onToggle={onToggleSort}>
          {t("table.status")}
        </SortableHeader>
      </tr>
    </thead>
  );
}
