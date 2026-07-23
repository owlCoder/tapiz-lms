import { ActionMenu, Edit, Trash, HardDrive, Gear, Book } from "@tapizlabs/ui";
import { DataTable, type Column } from "@tapizlabs/ui";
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

export function FMDepartmentsTable({
  departments,
  selectedDepartmentId,
  isLoading,
  emptyLabel,
  nameColumnLabel,
  shortNameColumnLabel,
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
  const columns: Column<FMDepartment>[] = [
    {
      id: "name",
      header: nameColumnLabel,
      cell: (dept) => (
        <span className="text-[13px] font-semibold text-txt-1">{dept.name}</span>
      ),
    },
    {
      id: "shortName",
      header: shortNameColumnLabel,
      cell: (dept) => (
        <span className="text-[11px] font-semibold text-txt-4">
          {dept.shortName ?? "-"}
        </span>
      ),
    },
  ];

  return (
    <DataTable<FMDepartment>
      data={departments}
      columns={columns}
      rowKey={(dept) => String(dept.id)}
      isLoading={isLoading}
      loadingRows={4}
      emptyState={emptyLabel}
      onRowClick={(dept) => onSelectDepartment(dept.id)}
      rowActions={(dept) => (
        <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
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
      )}
      mobileCard={(dept) => (
        <div
          onClick={() => onSelectDepartment(dept.id)}
          className={`cursor-pointer border-t border-border px-4 py-3 transition-colors ${
            selectedDepartmentId === dept.id
              ? "bg-primary-300/10"
              : ""
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[13px] font-semibold text-txt-1">{dept.name}</p>
              {dept.shortName && (
                <p className="text-[11px] font-semibold text-txt-4">
                  {dept.shortName}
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
                  { key: "edit", label: editLabel, icon: <Edit size={14} />, onSelect: () => onEditDepartment(dept) },
                  { key: "quota", label: quotaLabel, icon: <HardDrive size={14} />, onSelect: () => onQuotaDepartment(dept) },
                  { key: "delete", label: deleteLabel, icon: <Trash size={14} />, danger: true, onSelect: () => onDeleteDepartment(dept) },
                ]}
              />
            </div>
          </div>
        </div>
      )}
    />
  );
}

