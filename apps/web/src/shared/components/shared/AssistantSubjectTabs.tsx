import type { Subject } from "../../models/Subject";

interface AssistantSubjectTabsProps {
  subjects: Subject[];
  selectedId: number | null;
  onSelect: (subjectId: number) => void;
}

export function AssistantSubjectTabs({ subjects, selectedId, onSelect }: AssistantSubjectTabsProps) {
  if (subjects.length === 0) return null;

  return (
    <div className="flex overflow-x-auto">
      <div className="flex min-w-max gap-2">
        {subjects.map((subject) => {
          const active = selectedId === subject.id;
          return (
            <button
              key={subject.id}
              type="button"
              onClick={() => onSelect(subject.id)}
              className="flex min-w-44 flex-col items-start border px-3 py-2 text-left transition-colors"
              style={{
                background: active ? "rgba(94,231,255,0.08)" : "var(--color-ink-300)",
                borderColor: active ? "var(--color-primary-300)" : "var(--color-border-hi)",
                borderTopWidth: "2px",
                borderTopColor: active ? "var(--color-primary-300)" : "transparent",
              }}
            >
              <span className="text-xs font-semibold" style={{ color: active ? "var(--color-primary-300)" : "var(--color-txt-2)" }}>
                {subject.name}
              </span>
              <span className="mt-0.5 text-[10px] font-mono" style={{ color: "var(--color-txt-4)" }}>
                {subject.academicYear}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
