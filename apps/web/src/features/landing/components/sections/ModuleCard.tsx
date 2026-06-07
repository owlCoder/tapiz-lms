import { Link } from "react-router-dom";
import { ArrowRight } from "@tapizlabs/ui";
import type { ReactNode } from "react";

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
    <article
      className="relative overflow-hidden border p-6 sm:p-7"
      style={{
        background: `linear-gradient(180deg, color-mix(in srgb, ${accent} 10%, var(--color-ink-200)) 0%, var(--color-ink-200) 100%)`,
        borderColor: `color-mix(in srgb, ${accent} 35%, var(--color-border))`,
      }}
    >
      <div
        className="absolute right-0 top-0 h-28 w-28 translate-x-8 -translate-y-8 rounded-full opacity-60"
        style={{ background: `radial-gradient(circle, color-mix(in srgb, ${accent} 38%, transparent) 0%, transparent 68%)` }}
      />
      <div className="relative flex h-full flex-col gap-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[.18em]" style={{ color: accent }}>{badge}</div>
            <h3 className="mt-3 font-display text-2xl font-semibold tracking-[-0.03em] text-txt-1">{title}</h3>
          </div>
          <div
            className="flex h-12 w-12 items-center justify-center border"
            style={{
              color: accent,
              borderColor: `color-mix(in srgb, ${accent} 40%, var(--color-border))`,
              background: `color-mix(in srgb, ${accent} 12%, transparent)`,
            }}
          >
            {icon}
          </div>
        </div>

        <p className="max-w-md text-sm leading-relaxed text-txt-3">{description}</p>

        <ul className="grid gap-2 text-sm text-txt-2">
          {points.map((point) => (
            <li key={point} className="flex items-start gap-2.5">
              <span className="mt-1 inline-block h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: accent }} />
              <span>{point}</span>
            </li>
          ))}
        </ul>

        <Link
          to="/register"
          className="mt-auto inline-flex items-center gap-2 self-start border px-4 py-2 text-sm font-semibold transition-colors"
          style={{
            color: accent,
            borderColor: `color-mix(in srgb, ${accent} 40%, var(--color-border))`,
            background: `color-mix(in srgb, ${accent} 8%, transparent)`,
          }}
        >
          {cta}
          <ArrowRight size={14} />
        </Link>
      </div>
    </article>
  );
}
