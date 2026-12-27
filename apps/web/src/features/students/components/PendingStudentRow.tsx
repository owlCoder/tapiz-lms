import { Avatar, Button, Checkbox, Trash, UserCheck } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";

export interface PendingStudent {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  smer?: string;
  indexNumber?: number;
  enrollmentYear?: number;
}

interface PendingStudentRowProps {
  student: PendingStudent;
  picked: boolean;
  onPick: () => void;
  onApprove: () => void;
  onDelete: () => void;
}

/** One account that registered itself and waits for approval. */
export function PendingStudentRow({ student, picked, onPick, onApprove, onDelete }: PendingStudentRowProps) {
  const { t } = useNamespace("subjects");
  const name = `${student.lastName} ${student.firstName}`;
  const index = student.smer && student.indexNumber ? `${student.smer} ${student.indexNumber}/${student.enrollmentYear}` : student.smer;

  return (
    <li className={`flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-(--tapiz-card-border) px-4 py-2 ${picked ? "bg-(--tapiz-bg-soft)" : ""}`}>
      <Checkbox checked={picked} onChange={onPick} aria-label={name} />
      <div className="flex min-w-0 flex-1 basis-48 items-center gap-3">
        <Avatar name={name} size="sm" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-txt-1">{name}</p>
          <p className="truncate text-xs text-txt-3">{index && <span className="font-mono">{index} · </span>}{student.email}</p>
        </div>
      </div>
      <div className="ml-auto flex gap-1">
        <Button size="sm" variant="secondary" icon={<UserCheck size={15} />} onClick={onApprove}>{t("studentsPage.approveLabel")}</Button>
        <Button size="sm" variant="ghost" icon={<Trash size={15} />} onClick={onDelete}>{t("studentsPage.deleteLabel")}</Button>
      </div>
    </li>
  );
}
