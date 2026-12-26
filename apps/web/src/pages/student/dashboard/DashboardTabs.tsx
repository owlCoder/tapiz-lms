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

/** Every destination stays visible at any width: a grid on phones, a wrapping row above the panel. */
export function DashboardTabs({ items, activeId, onChange, label }: Props) {
  const prefix = useId();
  const active = items.find((t) => t.id === activeId);

  return (
    <div className="flex flex-col gap-3">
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
        className="grid grid-cols-2 gap-1 rounded-xl bg-ink-300 p-1 sm:flex sm:w-fit sm:max-w-full sm:flex-wrap"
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
              className={`flex min-h-11.5 min-w-0 items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold transition-colors ${
                isActive ? "bg-ink-200 text-txt-1 shadow-sm" : "text-txt-3 hover:text-txt-1"
              }`}
            >
              <span aria-hidden="true" className="flex shrink-0 items-center">{item.icon}</span>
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
        className="tapiz-card min-w-0 animate-fade-in-up overflow-hidden"
      >
        {active?.content ?? null}
      </div>
    </div>
  );
}
