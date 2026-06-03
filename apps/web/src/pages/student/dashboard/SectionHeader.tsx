import React from "react";

interface Props { number: string; title: string; }

export const SectionHeader = React.memo(function SectionHeader({ number, title }: Props) {
  return (
    <div className="flex items-baseline gap-3 mb-3 px-0.5">
      <span className="font-mono text-[11px] tracking-[.14em] text-signal-400">{number}</span>
      <span className="font-mono text-[11px] font-medium tracking-[.2em] text-txt-2">{title}</span>
    </div>
  );
});
