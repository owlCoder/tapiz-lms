import { ActionMenu, Edit, Trash, HardDrive, Gear, Book, Grid, SkeletonCard } from "@tapizlabs/ui";
import {
  COMPACT_CARD_CLASSNAME,
  COMPACT_CARD_EDGE_GLYPH_CLASSNAME,
} from "../../../../shared/components/ui/listRowStyles";
import { TableEmptyState } from "../../../../shared/components/shared/TableEmptyState";
import type { FMDepartment } from "./types";

interface FMDepartmentsTableProps {
  departments: FMDepartment[];
  selectedDepartmentId: number | null;
  isLoading: boolean;
  loadingLabel: string;
  emptyLabel: string;
  nameColumnLabel: string;
  shortNameColumnLabel: string;
  actionsColumnLabel: string;
  editLabel: string;
  deleteLabel: string;
  quotaLabel: string;
  subjectsLabel: string;
  onSelectDepartment: (departmentId: number) => void;
  onEditDepartment: (department: FMDepartment) => void;
  onDeleteDepartment: (department: FMDepartment) => void;
  onQuotaDepartment: (department: FMDepartment) => void;
  onSubjectsDepartment: (department: FMDepartment) => void;
}

/**
 * Card list (not a table): a department carries only a name and a short name,
 * so table columns read as mostly-empty. Selecting a card drives the chairs
 * panel beside it, hence the explicit selected state.
 */
export function FMDepartmentsTable({
  departments,
  selectedDepartmentId,
  isLoading,
  emptyLabel,
  actionsColumnLabel,
  editLabel,
  deleteLabel,
  quotaLabel,
  subjectsLabel,
  onSelectDepartment,
  onEditDepartment,
  onDeleteDepartment,
  onQuotaDepartment,
  onSubjectsDepartment,
}: FMDepartmentsTableProps) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {[0, 1, 2].map((i) => <SkeletonCard key={i} className="h-14 rounded-xl" />)}
      </div>
    );
  }

  if (departments.length === 0) {
    return <TableEmptyState icon={<Grid size={28} className="text-txt-3" />} message={emptyLabel} />;
  }

  return (
    <div className="space-y-3">
      {departments.map((dept) => {
        const isSelected = selectedDepartmentId === dept.id;

        return (
          <article
            key={dept.id}
            onClick={() => onSelectDepartment(dept.id)}
            className={`${COMPACT_CARD_CLASSNAME} cursor-pointer ${
              isSelected ? "border-primary-300/45 bg-primary-300/5" : ""
            }`}
          >
            <Grid aria-hidden="true" className={COMPACT_CARD_EDGE_GLYPH_CLASSNAME} />

            <div className="relative flex items-center gap-3">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-[10px] font-bold ${
                  isSelected
                    ? "border-primary-300/35 bg-primary-300/15 text-primary-300"
                    : "border-primary-300/15 bg-primary-300/8 text-primary-300"
                }`}
              >
                {dept.shortName ?? <Grid size={15} />}
              </span>

              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-semibold text-txt-1">{dept.name}</h3>
              </div>

              <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                <ActionMenu
                  label={actionsColumnLabel}
                  icon={<Gear size={12} />}
                  buttonVariant="secondary"
                  buttonSize="xs"
                  menuStyle={{ minWidth: "12rem" }}
                  items={[
                    { key: "edit", label: editLabel, icon: <Edit size={14} />, onSelect: () => onEditDepartment(dept) },
                    { key: "subjects", label: subjectsLabel, icon: <Book size={14} />, onSelect: () => onSubjectsDepartment(dept) },
                    { key: "quota", label: quotaLabel, icon: <HardDrive size={14} />, onSelect: () => onQuotaDepartment(dept) },
                    { key: "delete", label: deleteLabel, icon: <Trash size={14} />, danger: true, onSelect: () => onDeleteDepartment(dept) },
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
