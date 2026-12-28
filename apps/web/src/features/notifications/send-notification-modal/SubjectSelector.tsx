import { useNamespace } from "../../../i18n/useNamespace";
import type { Subject } from "../../../shared/models/Subject";
import { ChoiceRow } from "./ChoiceRow";

interface SubjectSelectorProps {
  subjects: Subject[];
  selectedSubjectId: number | null;
  onSelect: (subjectId: number) => void;
}

export function SubjectSelector({ subjects, selectedSubjectId, onSelect }: SubjectSelectorProps) {
  const { t } = useNamespace("notifications");

  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold text-txt-2">{t("modal.subjectLabel")}</p>
      {subjects.length === 0 ? (
        <p className="text-xs text-txt-3">{t("modal.noSubjects")}</p>
      ) : (
        <ul className="max-h-60 overflow-y-auto rounded-xl border border-(--tapiz-card-border)">
          {subjects.map((subject) => (
            <ChoiceRow
              key={subject.id}
              title={subject.name}
              detail={[subject.code, subject.academicYear].filter(Boolean).join(" · ")}
              checked={selectedSubjectId === subject.id}
              onSelect={() => onSelect(subject.id)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
