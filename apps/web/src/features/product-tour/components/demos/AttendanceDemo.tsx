import { useState } from "react";
import { buildMatrix } from "../../../attendance/components/matrix/matrixModel";
import { MatrixTable } from "../../../attendance/components/matrix/MatrixTable";
import { buildMockAttendance } from "../../models/mockAttendances";

export function AttendanceDemo() {
  const [data, setData] = useState(buildMockAttendance);
  const { terms, rows } = buildMatrix(data.sessions, data.attendances, data.students);

  return (
    <div className="max-h-112 overflow-auto rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg)">
      <MatrixTable
        terms={terms}
        rows={rows}
        onTerm={() => {}}
        onCell={(row, term) => setData((current) => {
          const sessionId = term.sessions[0]!.id;
          const mark = row.marks.get(term.key);
          const attendances = mark && mark !== "pending"
            ? current.attendances.filter((entry) => entry.id !== mark.id)
            : [...current.attendances, { id: row.student.id * 100 + sessionId, recordedAt: term.date, student: { id: row.student.id }, session: { id: sessionId } } as typeof current.attendances[number]];
          return { ...current, attendances };
        })}
      />
    </div>
  );
}
