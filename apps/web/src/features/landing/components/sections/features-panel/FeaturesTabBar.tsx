import type { LandingFeatureTab } from "./types";

type FeaturesTabBarProps = {
  tabs: LandingFeatureTab[];
  active: number;
  onChange: (index: number) => void;
};

export function FeaturesTabBar({ tabs, active, onChange }: FeaturesTabBarProps) {
  return (
    <div className="scrollbar-none mb-0 flex overflow-x-auto border-b border-border">
      {tabs.map((tab, index) => {
        const isActive = active === index;
        return (
          <button
            key={tab.id}
            onClick={() => onChange(index)}
            className="relative flex shrink-0 items-center gap-2 whitespace-nowrap border-0 bg-transparent px-4 py-3 font-display text-sm font-semibold transition-colors duration-150 sm:px-5"
            style={{
              color: isActive ? "var(--color-txt-1)" : "var(--color-txt-4)",
              borderBottom: isActive ? `2px solid ${tab.accent}` : "2px solid transparent",
              marginBottom: -1,
            }}
          >
            <span style={{ color: isActive ? tab.accent : "var(--color-txt-4)", transition: "color 0.15s" }}>
              {tab.icon}
            </span>
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
