import { Avatar, Button, Edit, RefreshCw } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import type { Student } from "../../../shared/models/Student";
import { fullName, indexLabel } from "../../../utils/studentNames";

export const REGISTERED_COLUMNS = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-4 md:grid-cols-[minmax(0,1fr)_8rem_4rem_15rem]";

interface RegisteredStudentRowProps {
  student: Student;
  resetting: boolean;
  onEdit: () => void;
  onReset: () => void;
}

/** One registered student. Narrow screens put the index under the name. */
export function RegisteredStudentRow({ student, resetting, onEdit, onReset }: RegisteredStudentRowProps) {
  const { t } = useNamespace("subjects");
  const name = fullName(student);
  const group = student.grupa != null ? `G${student.grupa}` : null;

  return (
    <li className={`${REGISTERED_COLUMNS} border-t border-(--tapiz-card-border) py-2`}>
      <div className="flex min-w-0 items-center gap-3">
        <Avatar name={name} size="sm" className={student.isActive ? "" : "opacity-50"} />
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-semibold text-txt-1">
            <span className="truncate">{name}</span>
            {!student.isActive && (
              <span className="shrink-0 rounded-full bg-(--tapiz-bg-surface-muted) px-2 py-0.5 text-2xs font-semibold text-txt-3">{t("students.table.inactive")}</span>
            )}
          </p>
          <p className="truncate font-mono text-xs text-txt-3 md:hidden">{indexLabel(student)}{group ? ` · ${group}` : ""}</p>
          <p className="truncate text-xs text-txt-3">{student.email}</p>
        </div>
      </div>
      <span className="hidden whitespace-nowrap font-mono text-xs-plus text-txt-1 md:block">{indexLabel(student)}</span>
      <span className="hidden text-xs-plus text-txt-3 md:block">{group ?? "-"}</span>
      <div className="flex justify-end gap-1">
        <Button size="sm" variant="ghost" icon={<Edit size={15} />} aria-label={t("students.table.editData")} onClick={onEdit}>
          <span className="hidden md:inline">{t("students.table.edit")}</span>
        </Button>
        <Button size="sm" variant="ghost" icon={<RefreshCw size={15} />} aria-label={t("students.table.resetPassword")} loading={resetting} onClick={onReset}>
          <span className="hidden md:inline">{t("students.table.resetPassword")}</span>
        </Button>
      </div>
    </li>
  );
}
