import { useNamespace } from "../../../i18n/useNamespace";
import type { StudentSubject } from "../../../shared/models/StudentSubject";
import { ListSearchInput } from "../../../shared/components/ui/ListSearchInput";
import { ChoiceRow } from "./ChoiceRow";

interface StudentPickerProps {
  search: string;
  onSearchChange: (value: string) => void;
  students: StudentSubject[];
  selectedStudentId: number | null;
  studentsLoading: boolean;
  onSelectStudent: (studentId: number) => void;
}

export function StudentPicker({ search, onSearchChange, students, selectedStudentId, studentsLoading, onSelectStudent }: StudentPickerProps) {
  const { t } = useNamespace("notifications");

  return (
    <div className="flex flex-col gap-2">
      <ListSearchInput value={search} onChange={onSearchChange} placeholder={t("modal.searchStudents")} />

      {studentsLoading ? (
        <p className="py-4 text-center text-xs text-txt-3">{t("modal.loadingStudents")}</p>
      ) : students.length === 0 ? (
        <p className="py-4 text-center text-xs text-txt-3">{t("modal.noStudents")}</p>
      ) : (
        <ul className="max-h-52 overflow-y-auto rounded-xl border border-(--tapiz-card-border)">
          {students.map(({ student }) => (
            <ChoiceRow
              key={student.id}
              title={`${student.lastName} ${student.firstName}`}
              detail={`${student.smer} ${student.indexNumber}/${student.enrollmentYear}`}
              checked={selectedStudentId === student.id}
              onSelect={() => onSelectStudent(student.id)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
