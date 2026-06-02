import { Trash } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { DataTable, type Column } from "../../../../shared/components/ui/table";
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
  onSelectDepartment: (departmentId: number) => void;
  onDeleteDepartment: (department: FMDepartment) => void;
}

export function FMDepartmentsTable({
  departments,
  selectedDepartmentId,
  isLoading,
  emptyLabel,
  nameColumnLabel,
  shortNameColumnLabel,
  deleteLabel,
  onSelectDepartment,
  onDeleteDepartment,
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
        <span className="font-mono text-[10px] uppercase tracking-wide text-txt-4">
          {dept.shortName ?? "—"}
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
        <div onClick={(e) => e.stopPropagation()}>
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
              ? "border-l-2 border-l-primary-300 bg-primary-300/10"
              : ""
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[13px] font-semibold text-txt-1">{dept.name}</p>
              {dept.shortName && (
                <p className="font-mono text-[10px] uppercase tracking-wide text-txt-4">
                  {dept.shortName}
                </p>
              )}
            </div>
            <div onClick={(e) => e.stopPropagation()}>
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
