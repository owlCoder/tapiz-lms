import React from "react";

interface Props {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
  delay?: number;
}

export const SectionBlock = React.memo(function SectionBlock({ icon, title, children, delay = 0 }: Props) {
  return (
    <div
      className="border border-border bg-ink-200"
      style={{ animation: "var(--animate-fade-in-up)", animationDelay: `${delay}ms` }}
    >
      <div className="border-b border-border px-4.5 py-3.5 flex items-center gap-2.5">
        <div className="grid size-8 shrink-0 place-items-center border border-border-hi bg-ink-300 text-primary-300">
          {icon}
        </div>
        <span className="font-mono text-[11px] tracking-[.16em] text-txt-2 font-medium">{title}</span>
      </div>
      {children}
    </div>
  );
});
