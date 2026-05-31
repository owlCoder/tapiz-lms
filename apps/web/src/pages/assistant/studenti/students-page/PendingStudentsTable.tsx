import { useTranslation } from "react-i18next";
import { FMPendingStudentTableRow, type FMStudentRow } from "../../../../features/facultyManager";

interface Props {
  students: FMStudentRow[];
  onApprove: (student: FMStudentRow) => void;
}

export function PendingStudentsTable({ students, onApprove }: Props) {
  const { t } = useTranslation("subjects");

  return (
    <div className="border border-border">
      <table className="w-full text-sm">
        <thead className="hidden md:table-header-group">
          <tr className="border-b border-border bg-ink-300">
            {["IME I PREZIME", "E-MAIL", "SMER / INDEKS", "STATUS", t("studentsPage.approveLabel").toUpperCase()].map((header) => (
              <th key={header} className="px-4 py-2.5 text-left font-mono text-[9px] font-semibold tracking-[.12em] text-txt-4">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {students.map((student) => (
            <FMPendingStudentTableRow key={student.id} s={student} onApprove={onApprove} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
