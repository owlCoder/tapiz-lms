import type { ReactNode } from "react";

interface NowCardProps {
  chip: string;
  chipIcon: ReactNode;
  title: string;
  text: string;
  /** Short facts under the text, each with its icon. */
  meta?: ReactNode;
  /** The actions, styled with the classes of `nowCardStyles`. */
  children: ReactNode;
}

/** The one accent card of an overview: what matters now. */
export function NowCard({ chip, chipIcon, title, text, meta, children }: NowCardProps) {
  return (
    <section className="flex min-w-0 flex-col gap-3 rounded-(--tapiz-radius-card) bg-(--tapiz-accent) p-4 text-(--tapiz-on-accent)">
      <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-(--tapiz-on-accent) px-2.5 py-1 text-xs font-semibold text-(--tapiz-accent)">
        {chipIcon}{chip}
      </span>
      <div>
        <h2 className="text-xl font-bold leading-tight tracking-tight">{title}</h2>
        <p className="mt-1 text-sm">{text}</p>
      </div>
      {meta && <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold">{meta}</p>}
      <div className="mt-auto flex flex-col gap-2">{children}</div>
    </section>
  );
}
