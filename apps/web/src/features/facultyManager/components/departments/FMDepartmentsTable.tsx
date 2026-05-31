import { Fragment } from "react";
import { Trash } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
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
  loadingLabel,
  emptyLabel,
  nameColumnLabel,
  shortNameColumnLabel,
  actionsColumnLabel,
  deleteLabel,
  onSelectDepartment,
  onDeleteDepartment,
}: FMDepartmentsTableProps) {
  return (
    <div className="border border-border">
      <table className="w-full table-collapse text-sm">
        <thead className="hidden md:table-header-group">
          <tr className="border-b border-border bg-ink-300">
            {[nameColumnLabel, shortNameColumnLabel, actionsColumnLabel].map((header) => (
              <th
                key={header}
                className="px-4 py-2.5 text-left font-mono text-[9px] font-semibold tracking-[.12em] text-txt-4"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            <tr>
              <td colSpan={3} className="px-4 py-6 text-center font-mono text-sm text-txt-4">
                {loadingLabel}
              </td>
            </tr>
          ) : departments.length === 0 ? (
            <tr>
              <td colSpan={3} className="px-4 py-10 text-center font-mono text-sm text-txt-4">
                {emptyLabel}
              </td>
            </tr>
          ) : (
            departments.map((department) => (
              <Fragment key={department.id}>
                <tr
                  onClick={() => onSelectDepartment(department.id)}
                  className={`hidden cursor-pointer border-t border-border transition-colors md:table-row ${
                    selectedDepartmentId === department.id
                      ? "border-l-2 border-l-primary-300 bg-primary-300/10"
                      : "hover:bg-ink-300/50"
                  }`}
                >
                  <td className="px-4 py-3 text-[13px] font-semibold text-txt-1">{department.name}</td>
                  <td className="px-4 py-3 font-mono text-[10px] uppercase tracking-wide text-txt-4">
                    {department.shortName ?? "—"}
                  </td>
                  <td className="px-4 py-3" onClick={(event) => event.stopPropagation()}>
                    <Button
                      variant="outline-danger"
                      size="xs"
                      icon={<Trash size={12} />}
                      onClick={() => onDeleteDepartment(department)}
                    >
                      {deleteLabel}
                    </Button>
                  </td>
                </tr>

                <tr
                  className={`cursor-pointer border-t border-border transition-colors md:hidden ${
                    selectedDepartmentId === department.id ? "border-l-2 border-l-primary-300 bg-primary-300/10" : ""
                  }`}
                  onClick={() => onSelectDepartment(department.id)}
                >
                  <td colSpan={3} className="px-4 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-[13px] font-semibold text-txt-1">{department.name}</p>
                        {department.shortName && (
                          <p className="font-mono text-[10px] uppercase tracking-wide text-txt-4">
                            {department.shortName}
                          </p>
                        )}
                      </div>
                      <div onClick={(event) => event.stopPropagation()}>
                        <Button
                          variant="outline-danger"
                          size="xs"
                          icon={<Trash size={12} />}
                          onClick={() => onDeleteDepartment(department)}
                        >
                          {deleteLabel}
                        </Button>
                      </div>
                    </div>
                  </td>
                </tr>
              </Fragment>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
