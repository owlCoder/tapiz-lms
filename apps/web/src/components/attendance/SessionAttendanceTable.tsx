// Table listing all attendances for a given subject with delete actions.
import { memo } from "react";
import { X } from "../icons";
import type { Attendance } from "../../models/attendance/Attendance";

interface AttendanceTableProps {
  attendances: Attendance[];
  onDeleteClick: (att: Attendance) => void;
  deleting?: boolean;
}

export const AttendanceTable = memo(function AttendanceTable({ attendances, onDeleteClick, deleting = false }: AttendanceTableProps) {
  if (attendances.length === 0) return null;

  return (
    <div className="card overflow-hidden p-0">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Student</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Termin</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider hidden md:table-cell">Evidentirano</th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Akcije</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-500/15">
            {attendances.map((a) => (
              <tr key={a.id} className="hover:bg-gray-50/70 transition-colors group">
                <td className="px-4 py-3">
                  <span className="font-medium text-gray-900">{a.student.lastName} {a.student.firstName}</span>
                  <p className="text-xs text-gray-400 mt-0.5 font-mono">
                    <span className="px-1 py-0.5 bg-primary-50 text-primary-700 rounded text-xs font-semibold mr-1">
                      {a.student.smer} {a.student.indexNumber}/{a.student.enrollmentYear}
                    </span>
                  </p>
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-primary-50 text-primary-700 rounded text-xs font-medium">
                    #{a.session.sessionNumber}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-400 text-xs hidden md:table-cell">
                  {new Date(a.recordedAt).toLocaleDateString("sr-RS", { day: "2-digit", month: "2-digit", year: "numeric" })}
                  {" "}{new Date(a.recordedAt).toLocaleTimeString("sr-RS", { hour: "2-digit", minute: "2-digit" })}
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => onDeleteClick(a)}
                    disabled={deleting}
                    className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:bg-red-50 px-2.5 py-1.5 rounded-lg transition-all disabled:opacity-50"
                  >
                    <X size={14} />
                    <span>Odsustvo</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
});
