import type { ReactNode } from "react";

type MockupShellProps = {
  title: string;
  children: ReactNode;
};

export function MockupShell({ title, children }: MockupShellProps) {
  return (
    <div className="flex h-full w-full flex-col font-mono text-xs text-[color:var(--landing-muted)]">
      <div className="flex shrink-0 items-center gap-1.5 border-b border-[color:var(--landing-border)] bg-[color:var(--landing-text)] px-4 py-3 text-[color:var(--landing-bg)]">
        <span className="h-2.5 w-2.5 bg-[color:var(--color-warn)]" />
        <span className="h-2.5 w-2.5 bg-[color:var(--landing-signal)]" />
        <span className="h-2.5 w-2.5 bg-[color:var(--color-good)]" />
        <span className="ml-3 text-[10px] text-[color:var(--landing-bg)] opacity-80">{title}</span>
      </div>
      {children}
    </div>
  );
}
