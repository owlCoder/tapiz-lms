import React from "react";

interface Props { title: string; id?: string; }

export const SectionHeader = React.memo(function SectionHeader({ title, id }: Props) {
  return (
    <div className="mb-3 flex items-center gap-3 px-0.5">
      <span aria-hidden="true" className="h-5 w-1 rounded-full bg-primary-300" />
      <h2 id={id} className="font-display text-lg font-semibold tracking-tight text-txt-1">{title}</h2>
    </div>
  );
});
