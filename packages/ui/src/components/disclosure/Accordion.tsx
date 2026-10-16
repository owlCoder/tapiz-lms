import type { BaseProps } from "../../types";
import type { ReactNode } from "react";

export interface AccordionItem {
  id: string;
  title: ReactNode;
  content: ReactNode;
  meta?: ReactNode;
  /** Interactive controls for the row (buttons, menus). Rendered beside the toggle, never inside it. */
  actions?: ReactNode;
  disabled?: boolean;
}

export interface AccordionProps extends BaseProps {
  items: AccordionItem[];
  openIds?: string[];
  onToggle?: (id: string) => void;

  allowMultiple?: boolean;
}

export function Accordion({ items, openIds = [], onToggle, className = "" }: AccordionProps) {
  return (
    <div className={`divide-y divide-(--tapiz-border-subtle) overflow-hidden rounded-lg border border-(--tapiz-border-subtle) bg-(--tapiz-bg-surface) ${className}`}>
      {items.map((item) => {
        const open = openIds.includes(item.id);
        return (
          <section key={item.id}>
            <div className="relative flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
              {/* The ::after layer stretches the toggle over the whole row, so the row stays clickable
                  while the actions sit above it as siblings instead of nested buttons. */}
              <button
                type="button"
                disabled={item.disabled}
                aria-expanded={open}
                onClick={() => onToggle?.(item.id)}
                className="min-w-0 flex-1 basis-56 text-left font-semibold text-(--tapiz-text-primary) after:absolute after:inset-0 disabled:opacity-40"
              >
                {item.title}
              </button>
              {item.actions ? <div className="relative z-10 flex flex-wrap items-center gap-1.5">{item.actions}</div> : null}
              <span className="flex shrink-0 items-center gap-3 text-(--tapiz-text-muted)">
                {item.meta}
                <span aria-hidden="true" className="text-lg text-(--tapiz-text-muted)">{open ? "−" : "+"}</span>
              </span>
            </div>
            {open ? <div className="border-t border-(--tapiz-border-subtle) px-4 py-4 text-sm text-(--tapiz-text-secondary)">{item.content}</div> : null}
          </section>
        );
      })}
    </div>
  );
}
