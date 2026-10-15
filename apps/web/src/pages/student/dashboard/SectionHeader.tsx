import React from "react";

interface Props { title: string; id?: string; }

/** Same look as the staff dashboard SectionHeader: title followed by a hairline rule. */
export const SectionHeader = React.memo(function SectionHeader({ title, id }: Props) {
  return (
    <div className="mb-3.5 flex items-center gap-4 px-0.5">
      <h2 id={id} className="shrink-0 font-display text-lg font-semibold tracking-tight text-txt-1">{title}</h2>
      <span aria-hidden="true" className="h-px flex-1 bg-border/70" />
    </div>
  );
});
