import type { CSSProperties } from "react";
import type { LandingFeatureItem } from "./types";

type FeatureCardProps = {
  feature: LandingFeatureItem;
};

export function FeatureCard({ feature }: FeatureCardProps) {
  return (
    <div className="border border-[color:var(--landing-border)] bg-[color:var(--landing-surface)] p-4" style={{ "--landing-accent": feature.accent } as CSSProperties}>
      <div className="mb-2 text-[10px] font-black uppercase tracking-[.16em] text-[color:var(--landing-accent)]">{feature.label}</div>
      <div className="mb-1 text-sm font-extrabold text-[color:var(--landing-text)]">{feature.title}</div>
      <div className="text-xs leading-relaxed text-[color:var(--landing-muted)]">{feature.body}</div>
    </div>
  );
}
