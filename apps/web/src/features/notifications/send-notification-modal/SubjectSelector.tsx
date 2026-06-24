import { useNamespace } from "../../../i18n/useNamespace";
import type { Subject } from "../../../shared/models/Subject";

interface SubjectSelectorProps {
  subjects: Subject[];
  selectedSubjectId: number | null;
  onSelect: (subjectId: number) => void;
}

export function SubjectSelector({ subjects, selectedSubjectId, onSelect }: SubjectSelectorProps) {
  const { t } = useNamespace("notifications");

  return (
    <div className="flex flex-col gap-2">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-[var(--color-txt-4)]">
        {t("modal.subjectLabel")}
      </p>
      {subjects.length === 0 ? (
        <p className="text-xs text-[var(--color-txt-4)]">{t("modal.noSubjects")}</p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {subjects.map((subject) => {
            const isActive = selectedSubjectId === subject.id;
            return (
              <button
                key={subject.id}
                type="button"
                onClick={() => onSelect(subject.id)}
                className={`flex flex-col items-start border px-3 py-1.5 text-left transition-colors duration-150 ${
                  isActive
                    ? "border-[var(--color-primary-300)] bg-[rgba(94,231,255,0.08)] text-[var(--color-primary-300)]"
                    : "border-[var(--color-border-hi)] bg-[var(--color-ink-300)] text-[var(--color-txt-3)] hover:border-[var(--color-border)]"
                }`}
              >
                <span className="text-xs">{subject.name}</span>
                <span
                  className={`mt-0.5 font-mono text-[10px] opacity-80 ${
                    isActive ? "text-[var(--color-primary-300)]" : "text-[var(--color-txt-4)]"
                  }`}
                >
                  {subject.academicYear}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
