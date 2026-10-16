import type { ReactNode } from "react";

export interface DashboardTab {
  id: string;
  label: string;
  icon: ReactNode;
  content: ReactNode;
}

interface Props {
  items: DashboardTab[];
  activeId: string;
  onChange: (id: string) => void;
  label: string;
}

/** Course workspace navigation. A rail on desktop becomes a compact horizontal scroller on mobile. */
export function DashboardTabs({ items, activeId, onChange, label }: Props) {
  const active = items.find((t) => t.id === activeId);

  return (
    <div className="overflow-hidden rounded-xl border border-border/70 bg-ink-200 shadow-sm lg:grid lg:grid-cols-[210px_minmax(0,1fr)]">
      <nav
        aria-label={label}
        role="tablist"
        className="flex gap-1 overflow-x-auto border-b border-border bg-ink-300/35 p-2 lg:flex-col lg:overflow-visible lg:border-b-0 lg:border-r lg:p-3"
      >
        {items.map((item) => {
          const isActive = item.id === activeId;
          return (
            <button
              key={item.id}
              id={`student-dashboard-tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`student-dashboard-panel-${item.id}`}
              onClick={() => onChange(item.id)}
              className={`group flex shrink-0 items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left text-sm font-medium transition-colors lg:w-full ${
                isActive
                  ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1 shadow-sm"
                  : "border-transparent text-txt-3 hover:border-border hover:bg-ink-200 hover:text-txt-1"
              }`}
            >
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors ${
                isActive ? "bg-(--tapiz-bg-surface-muted) text-txt-2" : "bg-ink-400 text-txt-4 group-hover:text-txt-2"
              }`}>
                {item.icon}
              </span>
              <span className="whitespace-nowrap lg:whitespace-normal">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div
        key={activeId}
        id={`student-dashboard-panel-${activeId}`}
        role="tabpanel"
        aria-labelledby={`student-dashboard-tab-${activeId}`}
        className="min-w-0 animate-fade-in-up bg-ink-200 lg:max-h-160 lg:min-h-112 lg:overflow-y-auto"
      >
        {active?.content ?? null}
      </div>
    </div>
  );
}
