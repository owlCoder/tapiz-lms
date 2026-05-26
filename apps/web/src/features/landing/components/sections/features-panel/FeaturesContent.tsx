import { FeatureCard } from "./FeatureCard";
import type { LandingFeatureTab } from "./types";

type FeaturesContentProps = {
  tab: LandingFeatureTab;
  active: number;
};

export function FeaturesContent({ tab, active }: FeaturesContentProps) {
  return (
    <div key={active} className="grid grid-cols-1 border border-t-0 border-border lg:grid-cols-2" style={{ animation: "fadeUp 0.3s ease both" }}>
      <div className="flex flex-col justify-between border-border p-8 lg:border-r">
        <div>
          <h3 className="mb-3 font-display text-2xl font-bold tracking-tight text-txt-1">{tab.headline}</h3>
          <p className="mb-8 text-sm leading-relaxed text-txt-3">{tab.sub}</p>
          <div className="grid grid-cols-1 gap-px bg-border sm:grid-cols-2">
            {tab.features.map((feature) => (
              <FeatureCard key={`${tab.id}-${feature.label}`} feature={feature} />
            ))}
          </div>
        </div>
      </div>

      <div className="relative min-h-[420px] overflow-hidden bg-ink-300">
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: `radial-gradient(ellipse at 70% 20%, ${tab.accent}10 0%, transparent 60%)` }}
        />
        <div className="absolute right-4 top-4 h-6 w-6 opacity-70" style={{ background: tab.accent }} />
        <div className="absolute bottom-4 left-4 h-4 w-4 opacity-40" style={{ background: tab.accent }} />
        <div className="absolute bottom-8 right-8 h-3 w-3 opacity-50" style={{ border: `1px solid ${tab.accent}` }} />
        <div className="absolute inset-6 overflow-hidden border border-border bg-ink-200 shadow-[0_24px_64px_-16px_rgba(0,0,0,0.5)]">
          {tab.mockup}
        </div>
      </div>
    </div>
  );
}
