import { Check, Search } from "../../../shared/components/icons";
import { useNamespace } from "../../../i18n/useNamespace";
import type { StudentSubject } from "../../../shared/models/StudentSubject";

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
      <div className="flex items-center gap-2 border border-[var(--color-border-hi)] bg-[var(--color-ink-300)] px-3 py-2">
        <Search size={13} className="shrink-0 text-[var(--color-txt-4)]" />
        <input
          className="flex-1 bg-transparent text-sm text-[var(--color-txt-1)] outline-none"
          placeholder={t("modal.searchStudents")}
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          autoFocus
        />
      </div>

      <div className="flex max-h-[168px] flex-col gap-px overflow-y-auto">
        {studentsLoading ? (
          <p className="py-4 text-center text-xs text-[var(--color-txt-4)]">{t("modal.loadingStudents")}</p>
        ) : students.length === 0 ? (
          <p className="py-4 text-center text-xs text-[var(--color-txt-4)]">{t("modal.noStudents")}</p>
        ) : (
          students.map((enrolledStudent) => {
            const isSelected = selectedStudentId === enrolledStudent.student.id;
            return (
              <button
                key={enrolledStudent.student.id}
                type="button"
                onClick={() => onSelectStudent(enrolledStudent.student.id)}
                className={`flex items-center gap-3 border px-3 py-2 text-left text-xs text-[var(--color-txt-1)] transition-colors duration-150 ${
                  isSelected
                    ? "border-[var(--color-primary-300)] bg-[rgba(94,231,255,0.06)]"
                    : "border-[var(--color-border-hi)] bg-[var(--color-ink-300)] hover:border-[var(--color-border)]"
                }`}
              >
                <span
                  className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border ${
                    isSelected
                      ? "border-[var(--color-primary-300)] bg-[var(--color-primary-300)]"
                      : "border-[var(--color-border-hi)] bg-transparent"
                  }`}
                >
                  {isSelected && <Check size={8} className="text-black" />}
                </span>

                <span className="flex-1">
                  {enrolledStudent.student.lastName} {enrolledStudent.student.firstName}
                </span>

                <span className="shrink-0 font-mono text-[10px] text-[var(--color-txt-4)]">
                  {enrolledStudent.student.smer} {enrolledStudent.student.indexNumber}/{enrolledStudent.student.enrollmentYear}
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

