// Tab content for AttendanceModal: renders the correct student list for the active tab.
import { CheckCircle, Info } from "../icons";
import { AttendanceDonutChart } from "./AttendanceDonutChart";
import { PresentStudentRow, AbsentStudentRow } from "./AttendanceStudentRow";
import { EmptyState } from "../shared/EmptyState";
import type { Attendance } from "../../models/attendance/Attendance";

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
      return (
        <div className="py-8 text-center">
          <div className="flex flex-col items-center justify-center gap-2 text-gray-500">
            <Info size={20} className="text-primary-500" />
            <p className="text-sm">{search ? `Nema rezultata za "${search}".` : "Nema evidentiranih prisustva za ovaj termin."}</p>
          </div>
        </div>
      );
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
      return <EmptyState icon={<Info size={24} className="text-primary-700" />}
        message={search ? `Nema rezultata za "${search}".` : "Nema evidentiranih prisustva za ovaj termin."} />;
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
    if (search) return <EmptyState icon={<Info size={24} className="text-primary-700" />} message={`Nema rezultata za "${search}".`} />;
    return (
      <div className="py-8 text-center">
        <span className="flex flex-col items-center gap-1">
          <CheckCircle size={32} className="text-emerald-400" />
          <p className="text-sm text-gray-500">Svi studenti su prisutni!</p>
        </span>
      </div>
    );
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
