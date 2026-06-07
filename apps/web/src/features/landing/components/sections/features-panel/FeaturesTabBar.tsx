import type { CSSProperties } from "react";
import type { LandingFeatureTab } from "./types";

type FeaturesTabBarProps = {
  tabs: LandingFeatureTab[];
  active: number;
  onChange: (index: number) => void;
};

export function FeaturesTabBar({ tabs, active, onChange }: FeaturesTabBarProps) {
  return (
    <div className="scrollbar-none mb-0 flex overflow-x-auto border border-[color:var(--landing-border-strong)] bg-[color:var(--landing-surface-strong)] px-2 pt-2">
      {tabs.map((tab, index) => {
        const isActive = active === index;
        return (
          <button
            key={tab.id}
            onClick={() => onChange(index)}
            className={isActive
              ? "relative flex shrink-0 items-center gap-2 whitespace-nowrap border border-[color:var(--landing-border-strong)] border-b-[color:var(--landing-surface-raised)] bg-[color:var(--landing-surface-raised)] px-4 py-3 font-display text-sm font-extrabold text-[color:var(--landing-text)] transition-colors duration-150 sm:px-5"
              : "relative flex shrink-0 items-center gap-2 whitespace-nowrap border border-transparent bg-transparent px-4 py-3 font-display text-sm font-extrabold text-[color:var(--landing-muted)] transition-colors duration-150 hover:text-[color:var(--landing-text)] sm:px-5"}
            style={{ marginBottom: -1, "--landing-accent": tab.accent } as CSSProperties}
          >
            <span className={isActive ? "text-[color:var(--landing-accent)]" : "text-[color:var(--landing-subtle)]"}>
              {tab.icon}
            </span>
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
