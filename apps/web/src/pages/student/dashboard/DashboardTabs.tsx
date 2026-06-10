import React from "react";

export interface DashboardTab {
  id: string;
  label: string;
  icon: React.ReactNode;
  content: React.ReactNode;
}

interface Props {
  items: DashboardTab[];
  activeId: string;
  onChange: (id: string) => void;
}

/**
 * On-theme navigation for the student dashboard sections. Renders as a responsive set of
 * segmented "chip" buttons that wrap onto multiple rows on narrow screens (no horizontal
 * scrolling) and fill the row evenly on wide ones. The selected section is clearly highlighted
 * with a primary tint, border and colored icon so it's obvious what's active and clickable.
 */
export function DashboardTabs({ items, activeId, onChange }: Props) {
  const active = items.find((t) => t.id === activeId);

  return (
    <div className="overflow-hidden border border-border-hi border-t-2 border-t-primary-300 bg-ink-200 shadow-[0_1px_0_rgba(0,0,0,0.03)]">
      <div
        role="tablist"
        className="flex flex-wrap gap-1.5 border-b border-border bg-ink-300/40 p-2"
      >
        {items.map((tab) => {
          const isActive = tab.id === activeId;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(tab.id)}
              className={`group flex min-w-34 flex-1 items-center justify-center gap-2 border px-3 py-2.5 text-xs font-semibold tracking-wide transition-colors
                ${isActive
                  ? "border-primary-300/60 bg-primary-300/12 text-primary-300"
                  : "border-border-hi bg-ink-200/60 text-txt-3 hover:border-border-hi hover:bg-ink-300 hover:text-txt-1"}`}
            >
              <span className={isActive ? "text-primary-300" : "text-txt-4 transition-colors group-hover:text-txt-2"}>
                {tab.icon}
              </span>
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>
      <div key={activeId} className="animate-fade-in-up">{active?.content}</div>
    </div>
  );
}
