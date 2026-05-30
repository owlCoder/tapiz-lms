import { AttendanceBar } from "./AttendanceBar";
import { TypeBreakdown } from "./TypeBreakdown";
import type { AbsenceRowsProps } from "./types";
import { formatIndex } from "./utils";

export function AbsenceMobileList({ students, totalSessions }: AbsenceRowsProps) {
  return (
    <div className="md:hidden">
      {students.map((student) => {
        const missedAll = student.attendedSessions === 0;
        return (
          <div key={student.id} className="flex flex-col gap-2 p-4 border-b border-border">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-semibold text-[13px] text-txt-1">{student.lastName} {student.firstName}</p>
                <p className="font-mono text-[10px] text-txt-4 mt-0.5">{formatIndex(student)}</p>
              </div>
              <span
                className={`font-mono text-[10px] font-bold px-2 py-0.5 border ${
                  missedAll ? "border-warn/40 bg-warn/8 text-warn" : "border-[#ffb45066] bg-[#ffb4500f] text-[#ffb450]"
                }`}
              >
                {student.attendedSessions}/{totalSessions}
              </span>
            </div>
            <AttendanceBar attended={student.attendedSessions} total={totalSessions} />
            <TypeBreakdown byType={student.byType} />
          </div>
        );
      })}
    </div>
  );
}
