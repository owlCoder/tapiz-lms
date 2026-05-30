import { AttendanceBar } from "./AttendanceBar";
import { SortTh } from "./SortTh";
import { TypeBreakdown } from "./TypeBreakdown";
import type { AbsenceDesktopTableProps } from "./types";
import { formatIndex } from "./utils";

export function AbsenceDesktopTable({ students, totalSessions, sortKey, sortDir, onToggleSort, labels }: AbsenceDesktopTableProps) {
  return (
    <div className="hidden md:block overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr>
            <SortTh col="name" sortKey={sortKey} sortDir={sortDir} onToggle={onToggleSort}>{labels.student}</SortTh>
            <SortTh col="index" sortKey={sortKey} sortDir={sortDir} onToggle={onToggleSort}>{labels.index}</SortTh>
            <SortTh col="attendance" sortKey={sortKey} sortDir={sortDir} onToggle={onToggleSort}>{labels.attendance}</SortTh>
            <th className="px-4 py-2.5 text-left font-mono text-[9px] font-semibold tracking-[0.18em] uppercase text-txt-4 bg-ink-300 border-b border-border">
              {labels.byType}
            </th>
          </tr>
        </thead>
        <tbody>
          {students.map((student) => (
            <tr key={student.id} className="odd:bg-ink-200 even:bg-ink-100 hover:bg-ink-300 transition-colors">
              <td className="px-4 py-2.5 border-b border-border">
                <p className="font-semibold text-txt-1">{student.lastName} {student.firstName}</p>
              </td>
              <td className="px-4 py-2.5 border-b border-border">
                <span className="font-mono text-[11px] text-txt-2">{formatIndex(student)}</span>
              </td>
              <td className="px-4 py-2.5 border-b border-border">
                <AttendanceBar attended={student.attendedSessions} total={totalSessions} />
              </td>
              <td className="px-4 py-2.5 border-b border-border">
                <TypeBreakdown byType={student.byType} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
