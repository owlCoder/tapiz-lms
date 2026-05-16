// Tab content for AttendanceModal: renders the correct student list for the active tab.
import { NoStudentsState } from "../../../../shared/components/shared/NoStudentsState";
import { AllPresentState } from "../../../../shared/components/shared/AllPresentState";
import { AttendanceDonutChart } from "./AttendanceDonutChart";
import { PresentStudentRow, AbsentStudentRow } from "./AttendanceStudentRow";

import type { Attendance } from "../../../../shared/models/Attendance";

type AttendanceTab = "svi" | "prisutni" | "odsutni";

export interface AttendanceStudent {
  id: number;
  firstName: string;
  lastName: string;
  indexNumber: number;
  smer: string;
  enrollmentYear: number;
}

export interface AllRow {
  kind: "prisutan" | "odsutan";
  key: number;
  student: AttendanceStudent;
  time: string | null;
}

interface Props {
  tab: AttendanceTab;
  search: string;
  presentCount: number;
  absentCount: number;
  filteredPresent: Attendance[];
  filteredAbsent: AttendanceStudent[];
  filteredAll: AllRow[];
}

function StudentList({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="border border-gray-100 rounded-xl overflow-hidden">{children}</div>
      <hr className="border-b border-primary-200/30" />
    </>
  );
}

export function AttendanceTabContent({
  tab, search, presentCount, absentCount,
  filteredPresent, filteredAbsent, filteredAll,
}: Props) {
  const showChart = !search && presentCount + absentCount > 0;

  if (tab === "svi") {
    if (filteredAll.length === 0) {
      return <NoStudentsState message={search ? `Nema rezultata za "${search}".` : "Nema evidentiranih prisustva za ovaj termin."} />;
    }
    return (
      <>
        {showChart && <AttendanceDonutChart presentCount={presentCount} absentCount={absentCount} />}
        <StudentList>
          {filteredAll.map((row) =>
            row.kind === "prisutan" ? (
              <PresentStudentRow key={row.key}
                id={row.student.id} firstName={row.student.firstName} lastName={row.student.lastName}
                smer={row.student.smer} indexNumber={row.student.indexNumber}
                enrollmentYear={row.student.enrollmentYear} recordedAt={row.time!} />
            ) : (
              <AbsentStudentRow key={row.key}
                firstName={row.student.firstName} lastName={row.student.lastName}
                smer={row.student.smer} indexNumber={row.student.indexNumber}
                enrollmentYear={row.student.enrollmentYear} />
            )
          )}
        </StudentList>
      </>
    );
  }

  if (tab === "prisutni") {
    if (filteredPresent.length === 0) {
      return <NoStudentsState message={search ? `Nema rezultata za "${search}".` : "Nema evidentiranih prisustva za ovaj termin."} />;
    }
    return (
      <>
        {showChart && <AttendanceDonutChart presentCount={presentCount} absentCount={absentCount} />}
        <StudentList>
          {filteredPresent.map((a) => (
            <PresentStudentRow key={a.id}
              id={a.student.id} firstName={a.student.firstName} lastName={a.student.lastName}
              smer={a.student.smer} indexNumber={a.student.indexNumber}
              enrollmentYear={a.student.enrollmentYear} recordedAt={a.recordedAt} />
          ))}
        </StudentList>
      </>
    );
  }

  // tab === "odsutni"
  if (filteredAbsent.length === 0) {
    if (search) return <NoStudentsState message={`Nema rezultata za "${search}".`} />;
    return <AllPresentState message="Svi studenti su prisutni!" />;
  }
  return (
    <>
      {showChart && <AttendanceDonutChart presentCount={presentCount} absentCount={absentCount} />}
      <StudentList>
        {filteredAbsent.map((s) => (
          <AbsentStudentRow key={s.id}
            firstName={s.firstName} lastName={s.lastName}
            smer={s.smer} indexNumber={s.indexNumber} enrollmentYear={s.enrollmentYear} />
        ))}
      </StudentList>
    </>
  );
}
