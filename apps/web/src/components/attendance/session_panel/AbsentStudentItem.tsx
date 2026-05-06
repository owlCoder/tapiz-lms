// Row for an absent student with a quick mark-present button.
import { Student } from "../../../models/students/Student";
import { Plus } from "../../icons";

interface AbsentStudentItemProps {
  student: Student;
  onAdd: (studentId: number) => void;
  isLoading: boolean;
  disabled: boolean;
}

export function AbsentStudentItem({ student, onAdd, isLoading, disabled }: AbsentStudentItemProps) {
  return (
    <div className="flex items-center justify-between py-2.5 px-3">
      <div className="flex flex-col gap-0.5 min-w-0">
        <span className="text-sm text-gray-700 truncate font-medium">{student.lastName} {student.firstName}</span>
        <span className="px-1.5 py-0.5 bg-red-50 text-red-700 rounded text-xs font-semibold self-start">
          {student.smer} {student.indexNumber}/{student.enrollmentYear}
        </span>
      </div>
      <button
        onClick={() => onAdd(student.id)}
        disabled={isLoading || disabled}
        className="shrink-0 ml-2 flex items-center gap-1 text-xs font-medium text-primary-700 hover:bg-primary-50 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-50"
      >
        {isLoading
          ? <span className="w-3 h-3 rounded-full border-2 border-primary-700 border-t-transparent animate-spin" />
          : <Plus size={14} className="mt-0.5" />}
        <span>Prisustvo</span>
      </button>
    </div>
  );
}