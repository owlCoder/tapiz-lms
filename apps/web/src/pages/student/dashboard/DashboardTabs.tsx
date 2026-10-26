import { useId, type ReactNode } from "react";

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

/** Every destination stays visible on phones; wide screens use the same options as a rail. */
export function DashboardTabs({ items, activeId, onChange, label }: Props) {
  const prefix = useId();
  const active = items.find((t) => t.id === activeId);

  return (
    <div className="overflow-hidden rounded-xl border border-border/70 bg-ink-200 shadow-sm lg:grid lg:grid-cols-[210px_minmax(0,1fr)]">
      <nav
        aria-label={label}
        role="tablist"
        onKeyDown={(event) => {
          const direction = ["ArrowRight", "ArrowDown"].includes(event.key) ? 1
            : ["ArrowLeft", "ArrowUp"].includes(event.key) ? -1 : 0;
          if (!direction && event.key !== "Home" && event.key !== "End") return;
          event.preventDefault();
          const index = items.findIndex((item) => item.id === activeId);
          const nextIndex = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1
            : (index + direction + items.length) % items.length;
          const next = items[nextIndex];
          if (next) {
            onChange(next.id);
            document.getElementById(`${prefix}-tab-${next.id}`)?.focus();
          }
        }}
        className="grid grid-cols-2 gap-1 border-b border-border/60 bg-ink-300/35 p-2 sm:grid-cols-3 lg:flex lg:flex-col lg:border-b-0 lg:border-r lg:p-3"
      >
        {items.map((item) => {
          const isActive = item.id === activeId;
          return (
            <button
              key={item.id}
              id={`${prefix}-tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              aria-controls={`${prefix}-panel-${item.id}`}
              onClick={() => onChange(item.id)}
              className={`group flex min-h-11 min-w-0 items-center gap-2 rounded-lg border px-2 py-2 sm:px-3 sm:py-2.5 text-left text-sm font-medium transition-colors lg:w-full ${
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
              <span className="min-w-0 break-words">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div
        key={activeId}
        id={`${prefix}-panel-${activeId}`}
        role="tabpanel"
        tabIndex={0}
        aria-labelledby={`${prefix}-tab-${activeId}`}
        className="min-w-0 animate-fade-in-up bg-ink-200 lg:max-h-160 lg:min-h-112 lg:overflow-y-auto"
      >
        {active?.content ?? null}
      </div>
    </div>
  );
}
