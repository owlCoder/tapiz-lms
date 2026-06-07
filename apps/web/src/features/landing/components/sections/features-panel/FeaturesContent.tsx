import type { CSSProperties } from "react";
import { FeatureCard } from "./FeatureCard";
import type { LandingFeatureTab } from "./types";

type FeaturesContentProps = {
  tab: LandingFeatureTab;
  active: number;
};

export function FeaturesContent({ tab, active }: FeaturesContentProps) {
  return (
    <div key={active} className="grid grid-cols-1 overflow-hidden border border-t-0 border-[color:var(--landing-border-strong)] bg-[color:var(--landing-surface-raised)] lg:grid-cols-2" style={{ animation: "landingFadeUp 0.3s ease both", "--landing-accent": tab.accent } as CSSProperties}>
      <div className="flex flex-col justify-between border-[color:var(--landing-border)] p-6 lg:border-r lg:p-8">
        <div>
          <h3 className="mb-3 font-display text-2xl font-black tracking-tight text-[color:var(--landing-text)]">{tab.headline}</h3>
          <p className="mb-8 text-sm leading-relaxed text-[color:var(--landing-muted)]">{tab.sub}</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {tab.features.map((feature) => (
              <FeatureCard key={`${tab.id}-${feature.label}`} feature={feature} />
            ))}
          </div>
        </div>
      </div>

      <div className="relative min-h-[420px] overflow-hidden bg-[color:var(--landing-surface)]">
        <div className="absolute inset-4 overflow-hidden border border-[color:var(--landing-border-strong)] bg-[color:var(--landing-surface-raised)] sm:inset-6">
          {tab.mockup}
        </div>
      </div>
    </div>
  );
}
