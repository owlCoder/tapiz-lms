import { Link } from "react-router-dom";
import { ArrowRight } from "@tapizlabs/ui";
import type { CSSProperties, ReactNode } from "react";

export type ModuleCardProps = {
  badge: string;
  title: string;
  description: string;
  points: string[];
  cta: string;
  icon: ReactNode;
  accent: string;
};

export function ModuleCard({ badge, title, description, points, cta, icon, accent }: ModuleCardProps) {
  return (
    <article className="brutal-card brutal-card-accent relative overflow-hidden p-6 sm:p-7" style={{ "--landing-accent": accent } as CSSProperties}>
      <div className="relative flex h-full flex-col gap-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-[10px] font-black uppercase tracking-[.18em] text-[color:var(--landing-accent)]">{badge}</div>
            <h3 className="mt-3 font-display text-2xl font-black tracking-[-0.04em] text-[color:var(--landing-text)]">{title}</h3>
          </div>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center border border-[color:var(--landing-border-strong)] bg-[color:var(--landing-surface-strong)] text-[color:var(--landing-accent)]">
            {icon}
          </div>
        </div>

        <p className="max-w-md text-sm leading-relaxed text-[color:var(--landing-muted)]">{description}</p>

        <ul className="grid gap-2 text-sm font-medium text-[color:var(--landing-muted)]">
          {points.map((point) => (
            <li key={point} className="flex items-start gap-2.5">
              <span className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 bg-[color:var(--landing-accent)]" />
              <span>{point}</span>
            </li>
          ))}
        </ul>

        <Link to="/register" className="mt-auto inline-flex items-center gap-2 self-start border border-[color:var(--landing-border-strong)] bg-[color:var(--landing-surface-strong)] px-4 py-2 text-sm font-extrabold text-[color:var(--landing-accent)] transition hover:-translate-y-0.5 hover:border-[color:var(--landing-text)]">
          {cta}
          <ArrowRight size={14} />
        </Link>
      </div>
    </article>
  );
}
