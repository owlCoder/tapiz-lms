import { ArrowLeft, Avatar, Button, Panel, Repeat, UserPlus } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import type { Student } from "../../../shared/models/Student";
import { fullName, indexLabel } from "../../../utils/studentNames";

interface UnassignedPanelProps {
  students: Student[];
  onRandomize: () => void;
  onBack: () => void;
}

/** Who still has no team. */
export function UnassignedPanel({ students, onRandomize, onBack }: UnassignedPanelProps) {
  const { t } = useNamespace("subjects");

  return (
    <div className="min-w-0 space-y-3">
      <Button size="sm" variant="ghost" className="lg:hidden" icon={<ArrowLeft size={15} />} onClick={onBack}>{t("teams.back")}</Button>
      <Panel
        title={t("teams.unassigned.title")}
        icon={<UserPlus size={17} />}
        count={students.length}
        action={<Button size="sm" variant="secondary" icon={<Repeat size={15} />} onClick={onRandomize}>{t("teams.randomize.open")}</Button>}
      >
        <ul className="grid sm:grid-cols-2">
          {students.map((student) => (
            <li key={student.id} className="flex min-w-0 items-center gap-3 border-t border-(--tapiz-card-border) px-4 py-2.5">
              <Avatar name={fullName(student)} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-txt-1">{fullName(student)}</span>
                <span className="block font-mono text-xs text-txt-3">{indexLabel(student)}</span>
              </span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
