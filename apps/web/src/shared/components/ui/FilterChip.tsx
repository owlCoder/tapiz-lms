import type { ReactNode } from "react";

interface FilterChipProps {
  icon: ReactNode;
  label: ReactNode;
  active: boolean;
  onClick: () => void;
}

/** One value of a filter that can be switched on and off. */
export function FilterChip({ icon, label, active, onClick }: FilterChipProps) {
  const surface = active
    ? "border-transparent bg-(--tapiz-selected) text-(--tapiz-selected-fg)"
    : "border-border text-txt-2 hover:border-txt-3 hover:text-txt-1";
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-semibold ${surface}`}>
      {icon}
      {label}
    </button>
  );
}
