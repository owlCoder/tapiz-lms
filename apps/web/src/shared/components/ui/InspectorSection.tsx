import { useState, type ReactNode } from "react";
import { ChevronDown } from "@tapizlabs/ui";

interface InspectorSectionProps {
  title: string;
  /** Adds a header that folds the section away; `defaultOpen` sets how it starts. */
  collapsible?: boolean;
  defaultOpen?: boolean;
  children: ReactNode;
}

export function InspectorSection({ title, collapsible = false, defaultOpen = true, children }: InspectorSectionProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="space-y-2.5 border-b border-(--tapiz-card-border) px-4 py-3.5">
      <h3 className="text-xs font-semibold text-txt-3">
        {collapsible ? (
          <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)} className="flex w-full cursor-pointer items-center justify-between gap-2 text-left hover:text-txt-1">
            {title}
            <ChevronDown size={14} aria-hidden className={open ? "rotate-180" : ""} />
          </button>
        ) : title}
      </h3>
      {(!collapsible || open) && children}
    </section>
  );
}
