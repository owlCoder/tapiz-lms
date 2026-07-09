import React from "react";

interface Props { title: string; }

export const SectionHeader = React.memo(function SectionHeader({ title }: Props) {
  return (
    <div className="mb-3 px-0.5">
      <span className="text-[11px] font-semibold uppercase tracking-wide text-txt-3">{title}</span>
    </div>
  );
});
