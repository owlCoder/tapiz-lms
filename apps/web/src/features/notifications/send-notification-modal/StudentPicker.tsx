import { Check } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import type { StudentSubject } from "../../../shared/models/StudentSubject";
import { ListSearchInput } from "../../../shared/components/ui/ListSearchInput";

interface StudentPickerProps {
  search: string;
  onSearchChange: (value: string) => void;
  students: StudentSubject[];
  selectedStudentId: number | null;
  studentsLoading: boolean;
  onSelectStudent: (studentId: number) => void;
}

export function StudentPicker({
  search,
  onSearchChange,
  students,
  selectedStudentId,
  studentsLoading,
  onSelectStudent,
}: StudentPickerProps) {
  const { t } = useNamespace("notifications");

  return (
    <div className="flex flex-col gap-2">
      <ListSearchInput value={search} onChange={onSearchChange} placeholder={t("modal.searchStudents")} />

      {studentsLoading ? (
        <p className="py-4 text-center text-xs text-txt-3">{t("modal.loadingStudents")}</p>
      ) : students.length === 0 ? (
        <p className="py-4 text-center text-xs text-txt-3">{t("modal.noStudents")}</p>
      ) : (
        <ul className="max-h-48 overflow-y-auto rounded-xl border border-(--tapiz-card-border)">
          {students.map((enrolledStudent) => {
            const { id, firstName, lastName, smer, indexNumber, enrollmentYear } = enrolledStudent.student;
            const isSelected = selectedStudentId === id;
            return (
              <li key={id} className="border-b border-(--tapiz-card-border) last:border-b-0">
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectStudent(id)}
                  className={`flex w-full cursor-pointer items-center gap-3 px-3 py-2.5 text-left text-sm text-txt-1 ${isSelected ? "bg-(--tapiz-selected-soft)" : "hover:bg-(--tapiz-hover)"}`}
                >
                  <span className={`grid size-4 shrink-0 place-items-center rounded-full border ${isSelected ? "border-transparent bg-(--tapiz-selected) text-(--tapiz-selected-fg)" : "border-(--tapiz-control-border)"}`}>
                    {isSelected ? <Check size={10} /> : null}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{lastName} {firstName}</span>
                  <span className="shrink-0 text-xs text-txt-3">{smer} {indexNumber}/{enrollmentYear}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
