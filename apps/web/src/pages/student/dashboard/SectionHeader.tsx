import React from "react";

interface Props { number: string; title: string; }

export const SectionHeader = React.memo(function SectionHeader({ number, title }: Props) {
  return (
    <div className="flex items-baseline gap-3 mb-3 px-0.5">
      <span className="text-[11px] font-semibold text-signal-400">{number}</span>
      <span className="text-[11px] font-medium text-txt-2">{title}</span>
    </div>
  );
});
