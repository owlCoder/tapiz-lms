import type { ReactNode } from "react";

interface RibbonProps {
  label: string;
  children: ReactNode;
}

/** The command strip of an editor, in named groups, as office programs lay it out. It scrolls sideways when narrow. */
export function Ribbon({ label, children }: RibbonProps) {
  return (
    <div role="toolbar" aria-label={label} className="flex shrink-0 overflow-x-auto border-b border-(--tapiz-card-border) bg-(--tapiz-bg-surface) py-1.5">
      {children}
    </div>
  );
}
