import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "@tapizlabs/ui";

export interface SubjectSection {
  id: string;
  label: string;
  icon: ReactNode;
}

interface SubjectSectionsProps {
  subjectId: number;
  sections: SubjectSection[];
  label: string;
}

/** The parts of a subject. Each is a page of its own, so a phone shows one thing at a time. */
export function SubjectSections({ subjectId, sections, label }: SubjectSectionsProps) {
  return (
    <nav aria-label={label} data-help="sections">
      <ul className="grid grid-cols-2 gap-2 lg:grid-cols-3">
        {sections.map((section) => (
          <li key={section.id}>
            <Link
              to={`/dashboard?subjectId=${subjectId}&tab=${section.id}`}
              className="flex h-full min-h-20 flex-col items-start justify-between gap-2 rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) p-3 shadow-(--tapiz-card-shadow) hover:bg-(--tapiz-hover) sm:min-h-14 sm:flex-row sm:items-center sm:justify-start sm:gap-3"
            >
              <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--tapiz-bg-surface-muted) text-txt-1">{section.icon}</span>
              <span className="min-w-0 text-sm font-semibold text-txt-1 sm:flex-1">{section.label}</span>
              <ChevronRight size={16} aria-hidden className="shrink-0 text-txt-4 max-sm:hidden" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
