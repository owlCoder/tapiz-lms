import { memo } from "react";
import { Student } from "../../models/students/Student";
import { StatusBadge } from "../shared/StatusBadge";
import { Spinner } from "../ui/feedback/Spinner";
import { Refresh, Edit } from "../icons";
import { Button } from "../ui/forms/Button";

const ResetIcon = () => <Refresh size={13} />;

interface Props {
  students: Student[];
  resetting: number | null;
  onResetRequest: (student: Student) => void;
  onEditRequest: (student: Student) => void;
}

export const StudentTable = memo(function StudentTable({ students, resetting, onResetRequest, onEditRequest }: Props) {
  // Helper to render action buttons – mobile uses grid, desktop uses flex wrap
  const renderActions = (student: Student, isMobile = false) => {
    if (isMobile) {
      return (
        <div className="grid grid-cols-2 gap-2 w-full">
          <Button
            variant="muted-primary"
            onClick={() => onEditRequest(student)}
            className="inline-flex items-center justify-center gap-1 border-0 hover:bg-primary-50 text-xs px-2.5 py-1.5 rounded-lg transition-colors"
          >
            <Edit size={14} />
            Izmena&nbsp;podataka
          </Button>
          <Button
            variant="outline-primary"
            onClick={() => onResetRequest(student)}
            disabled={resetting === student.id}
            className="inline-flex items-center justify-center gap-1 border-0 text-xs px-2.5 py-1.5 rounded-lg transition-colors">
            {resetting === student.id ? <Spinner size={14} /> : <ResetIcon />}
            Reset lozinke
          </Button>
        </div>
      );
    }
    return (
      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          onClick={() => onEditRequest(student)}
          className="inline-flex items-center gap-1 text-xs text-gray-600 hover:text-blue-700 hover:bg-blue-50 px-2.5 py-1.5 rounded-lg transition-colors"
        >
          <Edit size={14} />
          Izmena&nbsp;podataka
        </button>
        <button
          onClick={() => onResetRequest(student)}
          disabled={resetting === student.id}
          className="inline-flex items-center gap-1 text-xs text-gray-600 hover:text-primary-700 hover:bg-primary-50 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-40"
        >
          {resetting === student.id ? <Spinner size={14} /> : <ResetIcon />}
          Reset lozinke
        </button>
      </div>
    );
  };

  return (
    <div className="card overflow-hidden p-0">
      {/* Mobile: card layout (visible only on small screens) */}
      <div className="block md:hidden">
        {students.map((s, idx) => (
          <div
            key={s.id}
            className={`p-4 space-y-2 transition-all duration-150 ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'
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
                <div className="text-xs text-gray-400 dark:text-gray-500 break-all mt-0.5">{s.email}</div>
              </div>
              <div className="shrink-0">
                <StatusBadge variant={s.isActive ? "active" : "inactive"} label={s.isActive ? "Aktivan" : "Neaktivan"} />
              </div>
            </div>
            <div className="pt-2">
              {renderActions(s, true)}
            </div>
          </div>
        ))}
        {students.length === 0 && (
          <div className="text-center text-gray-400 dark:text-gray-500 text-sm py-8">Nema studenata.</div>
        )}
      </div>

      {/* Desktop: table layout (hidden on mobile, visible from md up) */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-sm min-w-160">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Indeks</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Ime i prezime</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider hidden lg:table-cell">Email</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Akcije</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {students.map((s, idx) => (
              <tr
                key={s.id}
                className={`${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/60'} hover:bg-gray-50/80 transition-all duration-150`}
              >
                <td className="px-4 py-3 font-mono text-sm font-medium text-gray-700 whitespace-nowrap">
                  <span className="px-1.5 py-0.5 bg-primary-50 text-primary-700 rounded text-xs font-semibold">
                    {s.smer} {s.indexNumber}/{s.enrollmentYear}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className="font-medium text-gray-900">{s.lastName} {s.firstName}</span>
                  <p className="text-xs text-gray-400 lg:hidden mt-0.5 break-all">{s.email}</p>
                </td>
                <td className="px-4 py-3 text-gray-400 hidden lg:table-cell text-xs font-mono break-all">{s.email}</td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <StatusBadge variant={s.isActive ? "active" : "inactive"} label={s.isActive ? "Aktivan" : "Neaktivan"} />
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex flex-wrap items-center justify-end gap-1">
                    {renderActions(s)}
                  </div>
                </td>
              </tr>
            ))}
            {students.length === 0 && (
              <tr>
                <td colSpan={5} className="text-center text-gray-400 text-sm py-8">Nema studenata.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
});