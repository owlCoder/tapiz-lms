import { useNamespace } from "../../../i18n/useNamespace";
import type { CourseYear } from "../../models/courses";

interface YearChipsProps {
  /** The years of one course, newest first. */
  years: CourseYear[];
  selectedId: number;
  onSelect: (subjectId: number) => void;
}

/** The academic years of the open subject; one press changes the year. */
export function YearChips({ years, selectedId, onSelect }: YearChipsProps) {
  const { t } = useNamespace("subjects");

  return (
    <div role="group" aria-label={t("years.label")} className="flex flex-wrap gap-1.5">
      {years.map((year) => (
        <button
          key={year.id}
          type="button"
          aria-pressed={year.id === selectedId}
          onClick={() => onSelect(year.id)}
          className={`min-h-8 cursor-pointer rounded-full px-3 text-xs font-semibold tabular-nums transition-colors ${
            year.id === selectedId ? "bg-(--tapiz-selected) text-(--tapiz-selected-fg)" : "bg-(--tapiz-bg-surface-muted) text-txt-2 hover:bg-ink-300"
          }`}
        >
          {year.academicYear}
          {year.isActive === false && <span className="ml-1 font-medium opacity-80">({t("years.archived")})</span>}
        </button>
      ))}
    </div>
  );
}
