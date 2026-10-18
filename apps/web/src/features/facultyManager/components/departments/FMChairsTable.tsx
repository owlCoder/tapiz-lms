import { ActionMenu, Edit, Eye, Trash, Gear, Layers } from "@tapizlabs/ui";
import {
  COMPACT_CARD_CLASSNAME,
  COMPACT_CARD_EDGE_GLYPH_CLASSNAME,
} from "../../../../shared/components/ui/listRowStyles";
import { TableEmptyState } from "../../../../shared/components/shared/TableEmptyState";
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

/** Card list, matching FMDepartmentsTable - see the note there on why not a table. */
export function FMChairsTable({
  chairs,
  selectedDepartmentId,
  selectedChairId,
  noDepartmentSelectedLabel,
  emptyLabel,
  actionsColumnLabel,
  viewLabel,
  editLabel,
  deleteLabel,
  onSelectChair,
  onEditChair,
  onDeleteChair,
}: FMChairsTableProps) {
  const data = selectedDepartmentId ? chairs : [];

  if (data.length === 0) {
    return (
      <TableEmptyState
        glyph="building"
        size="compact"
        message={!selectedDepartmentId ? noDepartmentSelectedLabel : emptyLabel}
      />
    );
  }

  return (
    <div className="space-y-3">
      {data.map((chair) => {
        const isSelected = selectedChairId === chair.id;

        return (
          <article
            key={chair.id}
            onClick={() => onSelectChair(chair.id)}
            className={`${COMPACT_CARD_CLASSNAME} cursor-pointer ${
              isSelected ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft)" : ""
            }`}
          >
            <Layers aria-hidden="true" className={COMPACT_CARD_EDGE_GLYPH_CLASSNAME} />

            <div className="relative flex items-center gap-3">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-3xs font-bold ${
                  isSelected
                    ? "border-(--tapiz-selected) bg-(--tapiz-selected) text-(--tapiz-selected-fg)"
                    : "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1"
                }`}
              >
                {chair.shortName ?? <Layers size={15} />}
              </span>

              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-semibold text-txt-1">{chair.name}</h3>
              </div>

              <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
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
          </article>
        );
      })}
    </div>
  );
}
