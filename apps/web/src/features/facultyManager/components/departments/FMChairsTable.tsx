import { ActionMenu, Edit, Eye, Trash, Gear } from "@tapizlabs/ui";
import { DataTable, type Column } from "@tapizlabs/ui";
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
  editLabel: string;
  deleteLabel: string;
  onSelectChair: (chairId: number) => void;
  onEditChair: (chair: FMChair) => void;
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
  actionsColumnLabel,
  viewLabel,
  editLabel,
  deleteLabel,
  onSelectChair,
  onEditChair,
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
        <span className="text-[11px] font-semibold text-txt-4">
          {chair.shortName ?? "-"}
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
        <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
          <ActionMenu
            label={actionsColumnLabel}
            icon={<Gear size={12} />}
            buttonVariant="secondary"
            buttonSize="xs"
            menuStyle={{ minWidth: "12rem" }}
            items={[
              { key: "view", label: viewLabel, icon: <Eye size={14} />, onSelect: () => onSelectChair(chair.id) },
              { key: "edit", label: editLabel, icon: <Edit size={14} />, onSelect: () => onEditChair(chair) },
              { key: "delete", label: deleteLabel, icon: <Trash size={14} />, danger: true, onSelect: () => onDeleteChair(chair) },
            ]}
          />
        </div>
      )}
      mobileCard={(chair) => (
        <div
          onClick={() => onSelectChair(chair.id)}
          className={`cursor-pointer border-t border-border px-4 py-3 transition-colors ${
            selectedChairId === chair.id
              ? "bg-signal-400/10"
              : ""
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[13px] font-semibold text-txt-1">{chair.name}</p>
              {chair.shortName && (
                <p className="text-[11px] font-semibold text-txt-4">
                  {chair.shortName}
                </p>
              )}
            </div>
            <div onClick={(e) => e.stopPropagation()}>
              <ActionMenu
                label={actionsColumnLabel}
                icon={<Gear size={12} />}
                buttonVariant="secondary"
                buttonSize="xs"
                menuStyle={{ minWidth: "12rem" }}
                items={[
                  { key: "view", label: viewLabel, icon: <Eye size={14} />, onSelect: () => onSelectChair(chair.id) },
                  { key: "edit", label: editLabel, icon: <Edit size={14} />, onSelect: () => onEditChair(chair) },
                  { key: "delete", label: deleteLabel, icon: <Trash size={14} />, danger: true, onSelect: () => onDeleteChair(chair) },
                ]}
              />
            </div>
          </div>
        </div>
      )}
    />
  );
}

