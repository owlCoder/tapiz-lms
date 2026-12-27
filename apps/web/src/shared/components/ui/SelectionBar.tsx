import type { ReactNode } from "react";

interface SelectionBarProps {
  /** How many rows are chosen, in words. */
  label: string;
  /** What can be done with them. */
  children: ReactNode;
  className?: string;
}

/** Takes the place of the column names while rows of a list are chosen. */
export function SelectionBar({ label, children, className = "" }: SelectionBarProps) {
  return (
    <div role="status" className={`flex min-h-12 flex-wrap items-center gap-2 bg-(--tapiz-selected) px-4 py-2 text-(--tapiz-selected-fg) ${className}`}>
      <p className="mr-auto text-sm font-semibold">{label}</p>
      {children}
    </div>
  );
}
