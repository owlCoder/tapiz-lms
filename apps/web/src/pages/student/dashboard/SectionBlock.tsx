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
      className="animate-fade-in-up border border-border-hi border-t-2 border-t-primary-300 bg-ink-200 shadow-[0_1px_0_rgba(0,0,0,0.03)]"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-center gap-2.5 border-b border-border bg-ink-300/55 px-4.5 py-3.5">
        <div className="grid size-8 shrink-0 place-items-center border border-border-hi bg-primary-300/8 text-primary-300">
          {icon}
        </div>
        <span className="font-mono text-[11px] font-medium tracking-[.16em] text-txt-2">{title}</span>
      </div>
      {children}
    </div>
  );
});
