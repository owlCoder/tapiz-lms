import { memo } from "react";
import { Student } from "../../models/students/Student";
import { StatusBadge } from "../shared/StatusBadge";
import { Spinner } from "../ui/feedback/Spinner";
import { Refresh, Edit } from "../icons";

const ResetIcon = () => (
  <Refresh size={13} />
);

interface Props {
  students: Student[];
  resetting: number | null;
  onResetRequest: (student: Student) => void;
  onEditRequest: (student: Student) => void;
}

export const StudentTable = memo(function StudentTable({ students, resetting, onResetRequest, onEditRequest }: Props) {
  return (
    <div className="card overflow-hidden p-0">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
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
            {students.map((s) => (
              <tr key={s.id} className="hover:bg-gray-50/70 transition-colors">
                <td className="px-4 py-3 font-mono text-sm font-medium text-gray-700">
                  <span className="px-1.5 py-0.5 bg-primary-50 text-primary-700 rounded text-xs font-semibold mr-1">{s.smer}&nbsp;
                  {s.indexNumber}/{s.enrollmentYear}</span>
                </td>
                <td className="px-4 py-3">
                  <span className="font-medium text-gray-900">{s.lastName} {s.firstName}</span>
                  <p className="text-xs text-gray-400 lg:hidden mt-0.5">{s.email}</p>
                </td>
                <td className="px-4 py-3 text-gray-400 hidden lg:table-cell text-xs font-mono">{s.email}</td>
                <td className="px-4 py-3">
                  <StatusBadge variant={s.isActive ? "active" : "inactive"} label={s.isActive ? "Aktivan" : "Neaktivan"} />
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1">
                    <button
                      onClick={() => onEditRequest(s)}
                      title="Izmeni podatke studenta"
                      className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-blue-700 hover:bg-blue-50 px-2.5 py-1.5 rounded-lg transition-colors"
                    >
                      <Edit size={13} />
                      Izmeni
                    </button>
                    <button onClick={() => onResetRequest(s)} disabled={resetting === s.id}
                      title="Resetuj lozinku na ***REMOVED***"
                      className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-primary-700 hover:bg-primary-50 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-40">
                      {resetting === s.id ? <Spinner size={13} /> : <ResetIcon />}
                      Reset lozinke
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
});
