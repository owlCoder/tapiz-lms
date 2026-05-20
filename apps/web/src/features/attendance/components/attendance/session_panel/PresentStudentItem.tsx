// Row for a present student with a quick remove-attendance button.
import { useTranslation } from "react-i18next";
import { Attendance } from "../../../../../shared/models/Attendance";
import { Student } from "../../../../../shared/models/Student";
import { X } from "../../../../../shared/components/icons";
import { Spinner } from "../../../../../shared/components/ui/feedback/Spinner";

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
        <span className="text-sm text-gray-900 truncate font-medium">{student.lastName} {student.firstName}</span>
        <span className="px-1.5 py-0.5 bg-primary-50 text-primary-700 rounded text-xs font-semibold self-start">
          {student.smer} {student.indexNumber}/{student.enrollmentYear}
        </span>
      </div>
      <button
        onClick={() => onDelete(attendance)}
        disabled={isLoading}
        className="shrink-0 ml-2 inline-flex items-center gap-1 font-(--font-mono) text-xs text-warn border border-warn px-2.5 py-1.5 hover:bg-warn/10 transition-colors disabled:opacity-50"
      >
        {isLoading
          ? <Spinner color="border-warn" />
          : <X size={12} />}
        <span>{t("panel.absenceBtn")}</span>
      </button>
    </div>
  );
}