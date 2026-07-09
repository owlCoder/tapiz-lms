// Row for an absent student with a quick mark-present button.
import { useTranslation } from "react-i18next";
import { Student } from "../../../../../shared/models/Student";
import { Plus } from "@tapizlabs/ui";
import { Spinner } from "@tapizlabs/ui";

interface AbsentStudentItemProps {
  student: Student;
  onAdd: (studentId: number) => void;
  isLoading: boolean;
  disabled: boolean;
}

export function AbsentStudentItem({ student, onAdd, isLoading, disabled }: AbsentStudentItemProps) {
  const { t } = useTranslation("attendance");
  return (
    <div className="flex items-center justify-between py-2.5 px-3">
      <div className="flex flex-col gap-0.5 min-w-0">
        <span className="text-sm text-txt-1 truncate font-medium">{student.lastName} {student.firstName}</span>
        <span className="self-start rounded border border-border-hi bg-ink-300 px-1.5 py-0.5 font-mono text-xs font-semibold text-txt-3">
          {student.smer} {student.indexNumber}/{student.enrollmentYear}
        </span>
      </div>
      <button
        onClick={() => onAdd(student.id)}
        disabled={isLoading || disabled}
        className="shrink-0 ml-2 inline-flex items-center gap-1 rounded-sm text-xs font-medium text-primary-300 border border-primary-300 px-2.5 py-1.5 hover:bg-primary-300/10 transition-colors disabled:opacity-50"
      >
        {isLoading
          ? <Spinner />
          : <Plus size={14} className="mt-0.5" />}
        <span>{t("panel.attendanceBtn")}</span>
      </button>
    </div>
  );
}

