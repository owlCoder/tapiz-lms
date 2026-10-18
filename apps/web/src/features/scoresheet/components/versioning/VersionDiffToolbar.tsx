import { Grid, Table } from "@tapizlabs/ui";
import { Badge } from "./DiffBadge";

interface VersionDiffToolbarProps {
  viewMode: "list" | "table";
  onViewModeChange: (nextMode: "list" | "table") => void;
  cellCount: number;
  rowAddedCount: number;
  rowRemovedCount: number;
  colCount: number;
  badgeCellsLabel: string;
  badgeRowAddedLabel: string;
  badgeRowRemovedLabel: string;
  badgeColsLabel: string;
  listViewTitle: string;
  tableViewTitle: string;
}

export function VersionDiffToolbar({
  viewMode,
  onViewModeChange,
  cellCount,
  rowAddedCount,
  rowRemovedCount,
  colCount,
  badgeCellsLabel,
  badgeRowAddedLabel,
  badgeRowRemovedLabel,
  badgeColsLabel,
  listViewTitle,
  tableViewTitle,
}: VersionDiffToolbarProps) {
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 pb-0 pt-3">
      <div className="flex flex-wrap gap-1">
        {cellCount > 0 && <Badge label={badgeCellsLabel} count={cellCount} color="var(--color-warning)" />}
        {rowAddedCount > 0 && <Badge label={badgeRowAddedLabel} count={rowAddedCount} color="var(--color-good)" />}
        {rowRemovedCount > 0 && <Badge label={badgeRowRemovedLabel} count={rowRemovedCount} color="var(--color-warn)" />}
        {colCount > 0 && <Badge label={badgeColsLabel} count={colCount} color="var(--color-primary-300)" />}
      </div>

      <div className="rounded-lg flex items-center gap-1 border border-border-hi bg-ink-400 p-0.5">
        <button
          onClick={() => onViewModeChange("list")}
          title={listViewTitle}
          className={`p-1.5 transition-colors ${
            viewMode === "list" ? "bg-ink-200 text-primary-400" : "bg-transparent text-txt-4"
          }`}
        >
          <Grid size={13} />
        </button>
        <button
          onClick={() => onViewModeChange("table")}
          title={tableViewTitle}
          className={`p-1.5 transition-colors ${
            viewMode === "table" ? "bg-ink-200 text-primary-400" : "bg-transparent text-txt-4"
          }`}
        >
          <Table size={13} />
        </button>
      </div>
    </div>
  );
}

