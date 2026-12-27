import type { ReactNode } from "react";

interface SubjectFormSectionProps {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}

/** A titled group of fields in the subject dialog. */
export function SubjectFormSection({ icon, title, children }: SubjectFormSectionProps) {
  return (
    <section>
      <h3 className="mb-3 flex items-center gap-2 border-b border-border pb-2 text-sm font-semibold text-txt-1">
        <span className="text-txt-3" aria-hidden="true">{icon}</span>
        {title}
      </h3>
      {children}
    </section>
  );
}
