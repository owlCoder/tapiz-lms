import { X, EmptyState, UserPlus } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import type { Student } from "../../../models/Student";
import { fullName, indexLabel } from "../../../../utils/studentNames";

interface PickedStudentsProps {
  students: Student[];
  onRemove: (studentId: number) => void;
}

/** Everyone chosen so far, across pages and searches. */
export function PickedStudents({ students, onRemove }: PickedStudentsProps) {
  const { t } = useNamespace("subjects");

  return (
    <aside className="hidden self-start rounded-xl bg-ink-300 p-3 lg:sticky lg:top-0 lg:block">
      <h4 className="flex items-center justify-between text-sm font-semibold text-txt-1">
        {t("enrollment.pickedTitle")}
        <span className="rounded-full bg-ink-200 px-2 py-0.5 text-xs tabular-nums">{students.length}</span>
      </h4>
      {students.length === 0 ? (
        <EmptyState surface={false} size="compact" icon={<UserPlus />} title={t("enrollment.pickedNone")} description={t("enrollment.pickedEmpty")} />
      ) : (
        <ul className="mt-2 max-h-80 space-y-1 overflow-y-auto">
          {students.map((student) => (
            <li key={student.id} className="flex items-center gap-2 rounded-lg bg-ink-200 py-1.5 pl-2.5 pr-1">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-semibold text-txt-1">{fullName(student)}</span>
                <span className="block font-mono text-2xs text-txt-3">{indexLabel(student)}</span>
              </span>
              <button type="button" onClick={() => onRemove(student.id)} aria-label={`${t("enrollment.removePicked")}: ${fullName(student)}`} title={t("enrollment.removePicked")} className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-md text-txt-3 hover:bg-ink-300 hover:text-txt-1">
                <X size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
