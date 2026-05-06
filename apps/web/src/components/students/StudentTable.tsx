// Table of registered students with edit and password-reset actions.
import { memo } from "react";
import { Edit, Refresh } from "../../components/icons";
import { Pagination } from "../../components/shared/Pagination";
import { NoStudentsState } from "../../components/shared/NoStudentsState";
import { Student } from "../../models/students/Student";
import { StatusBadge } from "../../components/ui/feedback/StatusBadge";

interface Props {
  students: Student[];
  resetting: number | null;
  onResetRequest: (student: Student) => void;
  onEditRequest: (student: Student) => void;
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  showPagination?: boolean;
  sortField?: string;
  sortDir?: "asc" | "desc";
  onSort?: (field: string) => void;
}

export const StudentTable = memo(function StudentTable({
  students,
  resetting,
  onResetRequest,
  onEditRequest,
  page,
  pageSize,
  totalItems,
  onPageChange,
  showPagination = true,
  sortField,
  sortDir,
  onSort,
}: Props) {
  const totalPages = Math.ceil(totalItems / pageSize);

  const SortIcon = ({ field }: { field: string }) => {
    const active = sortField === field;
    const arrow = active && sortDir === "desc" ? "↑" : "↓";
    return (
      <span className={`ml-1 text-xs ${active ? "text-primary-600" : "text-gray-300"}`}>
        {active ? arrow : "↕"}
      </span>
    );
  };

  const thSort = (field: string, label: string, extraCls = "") => (
    <th
      className={`text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider cursor-pointer select-none hover:bg-gray-100 transition-colors ${extraCls}`}
      onClick={() => onSort?.(field)}
    >
      {label}<SortIcon field={field} />
    </th>
  );

  const renderActions = (student: Student, isMobile = false) => {
    if (isMobile) {
      return (
        <div className="grid grid-cols-2 gap-2 w-full">
          <button
            onClick={() => onEditRequest(student)}
            className="flex items-center text-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-lg transition-colors"
          >
            <Edit size={14} />
            Izmena&nbsp;podataka
          </button>
          <button
            onClick={() => onResetRequest(student)}
            disabled={resetting === student.id}
            className="flex items-center text-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors"
          >
            {resetting === student.id
              ? <span className="w-3 h-3 rounded-full border-2 border-emerald-700 border-t-transparent animate-spin" />
              : <Refresh size={13} />}
            Reset lozinke
          </button>
        </div>
      );
    }
    return (
      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          onClick={() => onEditRequest(student)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-lg transition-colors"
        >
          <Edit size={14} />
          Izmena&nbsp;podataka
        </button>
        <button
          onClick={() => onResetRequest(student)}
          disabled={resetting === student.id}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors"
        >
          {resetting === student.id
            ? <span className="w-3 h-3 rounded-full border-2 border-emerald-700 border-t-transparent animate-spin" />
            : <Refresh size={13} />}
          Reset lozinke
        </button>
      </div>
    );
  };

  return (
    <div className="card overflow-hidden p-0">
      {/* Mobile card view */}
      <div className="block md:hidden">
        {students.map((s, idx) => (
          <div
            key={s.id}
            className={`p-4 space-y-2 transition-all duration-150 ${
              idx % 2 === 0 ? "bg-white" : "bg-gray-50"
            } hover:bg-gray-50/80 border-b border-gray-300`}
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="font-mono text-sm font-medium text-gray-400">
                  <span className="px-1.5 py-0.5 bg-primary-50 text-primary-700 rounded text-xs font-semibold">
                    {s.smer} {s.indexNumber}/{s.enrollmentYear}
                  </span>
                </div>
                <div className="font-medium text-gray-900 mt-1">{s.lastName} {s.firstName}</div>
                <div className="text-xs text-primary-600 break-all mt-0.5">{s.email}</div>
                {s.grupa != null && <div className="text-xs text-violet-600 mt-0.5">Grupa {s.grupa}</div>}
              </div>
              <div className="shrink-0">
                <StatusBadge variant={s.isActive ? "active" : "inactive"} label={s.isActive ? "Aktivan" : "Neaktivan"} />
              </div>
            </div>
            <div className="pt-2">{renderActions(s, true)}</div>
          </div>
        ))}
        {students.length === 0 && <NoStudentsState message="Nema registrovanih studenata." />}
      </div>

      {/* Desktop table view */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-sm min-w-160">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              {thSort("indexNumber", "Indeks")}
              {thSort("lastName", "Ime i prezime")}
              <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider hidden lg:table-cell">Email</th>
              {thSort("grupa", "Grupa", "hidden xl:table-cell")}
              {thSort("isActive", "Status")}
              <th className="text-right px-4 py-3 text-xs font-semibold uppercase tracking-wider">Akcije</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-primary-50">
            {students.map((s, idx) => (
              <tr
                key={s.id}
                className={`${
                  idx % 2 === 0 ? "bg-white" : "bg-gray-50/60"
                } hover:bg-gray-50/80 transition-all duration-150`}
              >
                <td className="px-4 py-3 font-mono text-sm font-medium text-gray-700 whitespace-nowrap">
                  <span className="px-1.5 py-0.5 bg-primary-50 text-primary-700 rounded text-xs font-semibold">
                    {s.smer} {s.indexNumber}/{s.enrollmentYear}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className="font-medium text-gray-900">{s.lastName} {s.firstName}</span>
                  <p className="text-xs text-primary-500 lg:hidden mt-0.5 break-all">{s.email}</p>
                </td>
                <td className="px-4 py-3 text-gray-400 hidden lg:table-cell text-xs font-mono break-all">{s.email}</td>
                <td className="px-4 py-3 hidden xl:table-cell text-xs text-gray-500 whitespace-nowrap">
                  {s.grupa != null ? <span className="px-1.5 py-0.5 bg-violet-50 text-violet-700 rounded text-xs font-medium">G{s.grupa}</span> : <span className="text-gray-300">—</span>}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <StatusBadge variant={s.isActive ? "active" : "inactive"} label={s.isActive ? "Aktivan" : "Neaktivan"} />
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex flex-wrap items-center justify-end gap-1">{renderActions(s)}</div>
                </td>
              </tr>
            ))}
            {students.length === 0 && (
              <tr>
                <td colSpan={5}><NoStudentsState message="Nema registrovanih studenata." /></td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination - only show if enabled and more than one page */}
      {showPagination && totalPages > 1 && (
        <div className="px-4 py-3 border-t border-gray-100">
          <Pagination
            page={page}
            totalPages={totalPages}
            onChange={onPageChange}
            totalItems={totalItems}
            pageSize={pageSize}
          />
        </div>
      )}
    </div>
  );
});