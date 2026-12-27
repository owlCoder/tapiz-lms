import { Avatar, Button, Checkbox, UserMinus } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { dateLocale } from "../../../utils/date";
import type { StudentSubject } from "../../../shared/models/StudentSubject";
import { fullName, indexLabel } from "../../../utils/studentNames";

interface EnrolledRowProps {
  enrollment: StudentSubject;
  picked: boolean;
  busy: boolean;
  onPick: () => void;
  onUnenroll: () => void;
}

/** One enrolled student. Narrow screens put the index under the name and leave out the date. */
export function EnrolledRow({ enrollment: { student, enrolledAt }, picked, busy, onPick, onUnenroll }: EnrolledRowProps) {
  const { t } = useNamespace("subjects");
  const name = fullName(student);

  return (
    <li className={`grid grid-cols-[1.125rem_minmax(0,1fr)_auto] items-center gap-x-3 border-t border-(--tapiz-card-border) px-4 py-2 sm:grid-cols-[1.125rem_minmax(0,1fr)_7.5rem_6rem_6.5rem] ${picked ? "bg-(--tapiz-bg-soft)" : ""}`}>
      <Checkbox checked={picked} onChange={onPick} aria-label={name} />
      <div className="flex min-w-0 items-center gap-3">
        <Avatar name={name} size="sm" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-txt-1">{name}</p>
          <p className="truncate font-mono text-xs text-txt-3 sm:hidden">{indexLabel(student)}</p>
        </div>
      </div>
      <span className="hidden whitespace-nowrap font-mono text-xs-plus text-txt-1 sm:block">{indexLabel(student)}</span>
      <span className="hidden whitespace-nowrap text-xs text-txt-3 sm:block">{new Date(enrolledAt).toLocaleDateString(dateLocale())}</span>
      <Button size="sm" variant="ghost" className="justify-self-end" icon={<UserMinus size={15} />} loading={busy} onClick={onUnenroll}>
        {t("enrollment.unenroll")}
      </Button>
    </li>
  );
}
