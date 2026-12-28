import type { ReactNode } from "react";
import { ArrowUpDown, ChevronDown, ChevronUp } from "@tapizlabs/ui";

interface SortHeaderProps<K extends string> {
  column: K;
  sort: { key: K; descending: boolean };
  onSort: (sort: { key: K; descending: boolean }) => void;
  children: ReactNode;
  className?: string;
}

/** A column name that orders the list by it, and turns the order round when pressed again. */
export function SortHeader<K extends string>({ column, sort, onSort, children, className = "" }: SortHeaderProps<K>) {
  const active = sort.key === column;
  const Icon = !active ? ArrowUpDown : sort.descending ? ChevronDown : ChevronUp;
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={() => onSort({ key: column, descending: active && !sort.descending })}
      className={`inline-flex cursor-pointer pointer-coarse:min-h-8 items-center gap-1 text-2xs font-semibold uppercase tracking-wide hover:text-txt-1 ${active ? "text-txt-1" : "text-txt-3"} ${className}`}
    >
      {children}
      <Icon size={12} />
    </button>
  );
}
