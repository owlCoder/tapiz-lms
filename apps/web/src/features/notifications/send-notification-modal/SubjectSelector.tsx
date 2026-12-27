import { BookOpen } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import type { Subject } from "../../../shared/models/Subject";
import { FilterChip } from "../../../shared/components/ui/FilterChip";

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
        <div className="flex flex-wrap gap-1.5">
          {subjects.map((subject) => (
            <FilterChip
              key={subject.id}
              icon={<BookOpen size={13} />}
              label={`${subject.name} · ${subject.academicYear}`}
              active={selectedSubjectId === subject.id}
              onClick={() => onSelect(subject.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
