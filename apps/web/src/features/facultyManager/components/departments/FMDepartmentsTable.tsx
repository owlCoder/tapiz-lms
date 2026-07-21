import { Trash, HardDrive } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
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
  deleteLabel: string;
  quotaLabel: string;
  onSelectDepartment: (departmentId: number) => void;
  onDeleteDepartment: (department: FMDepartment) => void;
  onQuotaDepartment: (department: FMDepartment) => void;
}

export function FMDepartmentsTable({
  departments,
  selectedDepartmentId,
  isLoading,
  emptyLabel,
  nameColumnLabel,
  shortNameColumnLabel,
  deleteLabel,
  quotaLabel,
  onSelectDepartment,
  onDeleteDepartment,
  onQuotaDepartment,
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
        <div className="flex justify-end gap-2" onClick={(e) => e.stopPropagation()}>
          <Button
            variant="secondary"
            size="xs"
            icon={<HardDrive size={12} />}
            onClick={() => onQuotaDepartment(dept)}
          >
            {quotaLabel}
          </Button>
          <Button
            variant="outline-danger"
            size="xs"
            icon={<Trash size={12} />}
            onClick={() => onDeleteDepartment(dept)}
          >
            {deleteLabel}
          </Button>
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
            <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
              <Button
                variant="secondary"
                size="xs"
                icon={<HardDrive size={12} />}
                onClick={() => onQuotaDepartment(dept)}
              >
                {quotaLabel}
              </Button>
              <Button
                variant="outline-danger"
                size="xs"
                icon={<Trash size={12} />}
                onClick={() => onDeleteDepartment(dept)}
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

