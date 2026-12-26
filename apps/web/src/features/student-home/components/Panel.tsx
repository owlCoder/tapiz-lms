import type { ReactNode } from "react";

/** A titled card of the home page: heading with its icon, and at most one action beside it. */
export function Panel({ title, icon, action, children }: { title: string; icon: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="tapiz-card flex min-w-0 flex-col p-4 sm:p-4.5">
      <div className="mb-2 flex min-h-9 items-center justify-between gap-3">
        <h2 className="flex min-w-0 items-center gap-2 text-base font-bold text-txt-1">
          <span aria-hidden="true">{icon}</span>
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function PanelEmpty({ children }: { children: ReactNode }) {
  return <p className="my-auto py-6 text-center text-sm text-txt-3">{children}</p>;
}
