import type { LandingFeatureCard } from "./types";

type FeatureCardProps = {
  feature: LandingFeatureCard;
};

export function FeatureCard({ feature }: FeatureCardProps) {
  return (
    <div className="beam-card group relative overflow-hidden bg-ink-200 p-5 transition-colors duration-200 hover:bg-ink-300">
      <div
        className="absolute left-0 right-0 top-0 h-px opacity-0 transition-opacity group-hover:opacity-100"
        style={{ background: `linear-gradient(90deg, transparent, ${feature.accent}, transparent)` }}
      />
      <div className="mb-2 text-[10px] font-bold tracking-widest" style={{ color: feature.accent }}>
        {feature.label}
      </div>
      <div className="mb-1 text-sm font-semibold text-txt-1">{feature.title}</div>
      <div className="text-xs leading-relaxed text-txt-4">{feature.body}</div>
    </div>
  );
}
