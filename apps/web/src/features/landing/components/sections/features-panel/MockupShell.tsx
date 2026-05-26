import type { ReactNode } from "react";

type MockupShellProps = {
  title: string;
  children: ReactNode;
};

export function MockupShell({ title, children }: MockupShellProps) {
  return (
    <div className="flex h-full w-full flex-col font-mono text-xs text-txt-3">
      <div className="flex shrink-0 items-center gap-1.5 border-b border-border px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F57]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#FFBD2E]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#28CA41]" />
        <span className="ml-3 text-[10px] text-txt-4">{title}</span>
      </div>
      {children}
    </div>
  );
}
