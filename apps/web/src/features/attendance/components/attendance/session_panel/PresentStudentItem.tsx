// Row for a present student with a quick remove-attendance button.
import { useTranslation } from "react-i18next";
import { Attendance } from "../../../../../shared/models/Attendance";
import { Student } from "../../../../../shared/models/Student";
import { X } from "@tapizlabs/ui";
import { Spinner } from "@tapizlabs/ui";

interface PresentStudentItemProps {
  student: Student;
  attendance: Attendance | undefined;
  onDelete: (attendance: Attendance) => void;
  isLoading: boolean;
}

export function PresentStudentItem({ student, attendance, onDelete, isLoading }: PresentStudentItemProps) {
  const { t } = useTranslation("attendance");
  if (!attendance) return null;
  return (
    <div className="flex items-center justify-between py-2.5 px-3 group">
      <div className="flex flex-col gap-0.5 min-w-0">
        <span className="text-sm text-txt-1 truncate font-medium">{student.lastName} {student.firstName}</span>
        <span className="self-start rounded border border-border-hi bg-ink-300 px-1.5 py-0.5 font-mono text-xs font-semibold text-primary-300">
          {student.smer} {student.indexNumber}/{student.enrollmentYear}
        </span>
      </div>
      <button
        onClick={() => onDelete(attendance)}
        disabled={isLoading}
        className="shrink-0 ml-2 inline-flex items-center gap-1 rounded-sm text-xs font-medium text-warn border border-warn px-2.5 py-1.5 hover:bg-warn/10 transition-colors disabled:opacity-50"
      >
        {isLoading
          ? <Spinner color="border-warn" />
          : <X size={12} />}
        <span>{t("panel.absenceBtn")}</span>
      </button>
    </div>
  );
}

