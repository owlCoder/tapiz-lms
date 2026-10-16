import { ChevronRight } from "@tapizlabs/ui";
import type { SettingsSection, SettingsSectionGroup } from "./settingsSections.types";

interface SettingsNavProps {
  groups: SettingsSectionGroup[];
  activeId: SettingsSection | null;
  onSelect: (id: SettingsSection) => void;
  /**
   * `rail`: compact sticky list beside the content on large screens.
   * `list`: the phone home screen, one tappable row per section with its description.
   */
  variant: "rail" | "list";
  emptyLabel: string;
}

/** Grouped settings navigation, shared by the desktop rail and the phone home list. */
export function SettingsNav({ groups, activeId, onSelect, variant, emptyLabel }: SettingsNavProps) {
  const visible = groups.filter((group) => group.sections.length > 0);
  if (visible.length === 0) {
    return <p className="px-1 py-6 text-center text-sm text-txt-3">{emptyLabel}</p>;
  }

  return (
    <nav className="flex flex-col gap-5">
      {visible.map((group) => (
        <div key={group.key}>
          <p className="mb-2 flex items-center gap-2 px-1 text-xs font-semibold uppercase tracking-widest text-txt-3">
            <span aria-hidden="true" className="h-px w-3 bg-current" />
            {group.label}
          </p>

          <ul className={variant === "list" ? "overflow-hidden rounded-2xl border border-border/60 bg-ink-200 shadow-sm" : "flex flex-col gap-0.5"}>
            {group.sections.map((section) => {
              const active = section.id === activeId;
              if (variant === "list") {
                return (
                  <li key={section.id} className="border-b border-border/50 last:border-b-0">
                    <button
                      type="button"
                      onClick={() => onSelect(section.id)}
                      className="flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors active:bg-ink-300"
                    >
                      <span className="tapiz-icon-tile grid size-10 shrink-0 place-items-center rounded-xl">
                        {section.icon}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-txt-1">{section.label}</span>
                        <span className="mt-0.5 line-clamp-2 block text-xs text-txt-3">{section.description}</span>
                      </span>
                      <ChevronRight size={16} className="shrink-0 text-txt-4" />
                    </button>
                  </li>
                );
              }
              return (
                <li key={section.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(section.id)}
                    aria-current={active ? "page" : undefined}
                    className={`group flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors ${
                      active
                        ? "border-border/60 bg-ink-200 font-semibold text-txt-1 shadow-sm"
                        : "border-transparent font-medium text-txt-2 hover:bg-ink-200/60 hover:text-txt-1"
                    }`}
                  >
                    <span
                      className={`grid size-8 shrink-0 place-items-center rounded-lg transition-colors ${
                        active ? "bg-(--tapiz-selected) text-(--tapiz-selected-fg)" : "bg-ink-300 text-txt-3 group-hover:text-txt-1"
                      }`}
                    >
                      {section.icon}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{section.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
