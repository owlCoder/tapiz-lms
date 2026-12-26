import type { ReactNode } from "react";
import { WeekStrip } from "../../../../shared/components/ui/WeekStrip";

interface PageHeroProps {
  icon: ReactNode;
  eyebrow: string;
  title: string;
  intro: string;
  actions?: ReactNode;
  /** Facts, a search field or the latest entry, shown beside the text on wide screens. */
  aside?: ReactNode;
}

/** The ink panel every public subpage opens with. */
export function PageHero({ icon, eyebrow, title, intro, actions, aside }: PageHeroProps) {
  return (
    <section className="site-wrap site-hero">
      <div className={`site-hero__panel ${aside ? "has-aside" : ""}`}>
        <div className="site-hero__text">
          <p className="site-eyebrow">
            <span aria-hidden="true">{icon}</span>
            {eyebrow}
          </p>
          <h1>{title}</h1>
          <p className="site-hero__intro">{intro}</p>
          {actions ? <div className="site-actions">{actions}</div> : null}
        </div>
        {aside ? <div className="site-hero__aside">{aside}</div> : null}
        <WeekStrip />
      </div>
    </section>
  );
}
