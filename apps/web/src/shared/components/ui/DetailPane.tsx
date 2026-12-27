import type { ReactNode } from "react";
import { Button, ChevronLeft } from "@tapizlabs/ui";

interface DetailPaneProps {
  title: string;
  /** Status and facts under the title. */
  meta?: ReactNode;
  actions?: ReactNode;
  /** A phone's way back to the list. */
  back: { label: string; onBack: () => void };
  /** Pagination and the like, pinned under the body. */
  footer?: ReactNode;
  children: ReactNode;
}

/** The detail side of a ListDetail page: a header with actions over a scrolling body. */
export function DetailPane({ title, meta, actions, back, footer, children }: DetailPaneProps) {
  return (
    <article className="flex min-h-0 flex-1 flex-col">
      <header className="flex flex-wrap items-start gap-3 border-b border-(--tapiz-card-border) p-4">
        <span className="lg:hidden">
          <Button variant="ghost" size="sm" icon={<ChevronLeft size={16} />} aria-label={back.label} title={back.label} onClick={back.onBack} />
        </span>
        <div className="min-w-0 flex-1 basis-56">
          <h2 className="text-lg font-semibold wrap-break-word text-txt-1">{title}</h2>
          {meta && <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-txt-3">{meta}</div>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </header>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">{children}</div>
      {footer && <div className="border-t border-(--tapiz-card-border) px-4 py-2">{footer}</div>}
    </article>
  );
}
