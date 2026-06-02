import { Eye, Trash } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { DataTable, type Column } from "../../../../shared/components/ui/table";
import type { FMChair } from "./types";

interface FMChairsTableProps {
  chairs: FMChair[];
  selectedDepartmentId: number | null;
  selectedChairId: number | null;
  noDepartmentSelectedLabel: string;
  emptyLabel: string;
  nameColumnLabel: string;
  shortNameColumnLabel: string;
  actionsColumnLabel: string;
  viewLabel: string;
  deleteLabel: string;
  onSelectChair: (chairId: number) => void;
  onDeleteChair: (chair: FMChair) => void;
}

export function FMChairsTable({
  chairs,
  selectedDepartmentId,
  selectedChairId,
  noDepartmentSelectedLabel,
  emptyLabel,
  nameColumnLabel,
  shortNameColumnLabel,
  viewLabel,
  deleteLabel,
  onSelectChair,
  onDeleteChair,
}: FMChairsTableProps) {
  const columns: Column<FMChair>[] = [
    {
      id: "name",
      header: nameColumnLabel,
      cell: (chair) => (
        <span className="text-[13px] font-semibold text-txt-1">{chair.name}</span>
      ),
    },
    {
      id: "shortName",
      header: shortNameColumnLabel,
      cell: (chair) => (
        <span className="font-mono text-[10px] uppercase tracking-wide text-txt-4">
          {chair.shortName ?? "—"}
        </span>
      ),
    },
  ];

  const emptyState = !selectedDepartmentId ? noDepartmentSelectedLabel : emptyLabel;
  const data = selectedDepartmentId ? chairs : [];

  return (
    <DataTable<FMChair>
      data={data}
      columns={columns}
      rowKey={(chair) => String(chair.id)}
      emptyState={emptyState}
      onRowClick={(chair) => onSelectChair(chair.id)}
      rowActions={(chair) => (
        <div
          className="flex gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <Button
            variant="outline-secondary"
            size="xs"
            icon={<Eye size={12} />}
            onClick={() => onSelectChair(chair.id)}
          >
            {viewLabel}
          </Button>
          <Button
            variant="outline-danger"
            size="xs"
            icon={<Trash size={12} />}
            onClick={() => onDeleteChair(chair)}
          >
            {deleteLabel}
          </Button>
        </div>
      )}
      mobileCard={(chair) => (
        <div
          onClick={() => onSelectChair(chair.id)}
          className={`cursor-pointer border-t border-border px-4 py-3 transition-colors ${
            selectedChairId === chair.id
              ? "border-l-2 border-l-signal-400 bg-signal-400/10"
              : ""
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[13px] font-semibold text-txt-1">{chair.name}</p>
              {chair.shortName && (
                <p className="font-mono text-[10px] uppercase tracking-wide text-txt-4">
                  {chair.shortName}
                </p>
              )}
            </div>
            <div className="flex gap-1.5" onClick={(e) => e.stopPropagation()}>
              <Button
                variant="outline-secondary"
                size="xs"
                icon={<Eye size={12} />}
                onClick={() => onSelectChair(chair.id)}
              >
                {viewLabel}
              </Button>
              <Button
                variant="outline-danger"
                size="xs"
                icon={<Trash size={12} />}
                onClick={() => onDeleteChair(chair)}
              >
                {deleteLabel}
              </Button>
            </div>
          </div>
        </div>
      )}
    />
  );
}
