import type { ReactNode } from "react";
import { Check } from "@tapizlabs/ui";

interface DocumentTemplateOptionProps {
  name: string;
  description: string;
  icon: ReactNode;
  active: boolean;
  onSelect: () => void;
  onOpen: () => void;
}

export function DocumentTemplateOption({ name, description, icon, active, onSelect, onOpen }: DocumentTemplateOptionProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onSelect}
      onDoubleClick={onOpen}
      className={`flex w-full min-w-0 cursor-pointer items-start gap-3 rounded-xl border p-3 text-left ${active ? "border-txt-1 bg-(--tapiz-bg-soft)" : "border-(--tapiz-card-border) hover:border-txt-3"}`}
    >
      <span className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${active ? "bg-(--tapiz-selected) text-(--tapiz-selected-fg)" : "bg-(--tapiz-bg-surface-muted) text-txt-2"}`}>
        {active ? <Check size={17} /> : icon}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold text-txt-1">{name}</span>
        <span className="mt-0.5 line-clamp-2 block text-xs text-txt-4">{description}</span>
      </span>
    </button>
  );
}
