import { Book, Button, EmptyState, Panel, Plus } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import type { AssignItem } from "./types";

interface DepartmentSubjectsProps {
  subjects: AssignItem[];
  onAssign: () => void;
}

export function DepartmentSubjects({ subjects, onAssign }: DepartmentSubjectsProps) {
  const { t } = useNamespace("admin");

  return (
    <div data-help="subjects" className="min-w-0">
      <Panel
        title={t("fm.departments.subjectAssignment.action")}
        icon={<Book size={16} />}
        count={subjects.length}
        action={<Button variant="secondary" size="sm" icon={<Plus size={14} />} onClick={onAssign}>{t("fm.departments.subjectAssignment.assign")}</Button>}
      >
        {subjects.length === 0 ? (
          <div className="border-t border-(--tapiz-card-border)">
            <EmptyState size="compact" surface={false} icon={<Book size={20} />} title={t("fm.departments.subjectAssignment.empty")} />
          </div>
        ) : (
          <ul>
            {subjects.map((subject) => (
              <li key={subject.id} className="border-t border-(--tapiz-card-border) px-4 py-3">
                <p className="truncate text-sm font-semibold text-txt-1">{subject.title}</p>
                <p className="truncate text-xs text-txt-3">{subject.meta}</p>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
