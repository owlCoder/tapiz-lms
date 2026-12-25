import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Lock, Wrench } from "@tapizlabs/ui";
import type { NavGroup } from "../../../../types/NavItem";
import { NavPinButton } from "../../../../features/personalization";
import { usePlan } from "../../../../features/plan";

interface DesktopSidebarNavGroupProps {
  group: NavGroup;
  collapsed: boolean;
  pathname: string;
  isOpen: boolean;
  onToggle: (key: string) => void;
  /** Collapsed sidebar: widen it with this group open. */
  onExpand: (key: string) => void;
}

export function DesktopSidebarNavGroup({
  group,
  collapsed,
  pathname,
  isOpen,
  onToggle,
  onExpand,
}: DesktopSidebarNavGroupProps) {
  const { t } = useTranslation("misc");
  const { hasFeature } = usePlan();
  const groupLocked = !!(group.requiredFeature && !hasFeature(group.requiredFeature));
  const hasActive = group.items.some((item) => item.to === pathname);

  return (
    <div className="mb-1">
      {collapsed ? (
        <button
          type="button"
          data-nav-item
          onClick={() => onExpand(group.key)}
          title={group.label}
          aria-label={group.label}
          className={`mx-2.5 flex min-h-10 w-[calc(100%-1.25rem)] cursor-pointer items-center justify-center rounded-xl border px-0 py-1.5 transition-[background-color,border-color,color,box-shadow] duration-150 ${
            hasActive ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1" : groupLocked ? "border-transparent text-txt-4 opacity-70 hover:border-border/45 hover:bg-ink-300/55 hover:text-txt-2" : "border-transparent text-txt-2 hover:border-border/45 hover:bg-ink-300/55 hover:text-txt-1"
          }`}
        >
          <span className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${hasActive ? "bg-(--tapiz-selected) text-(--tapiz-selected-fg)" : ""}`}>{group.icon}</span>
        </button>
      ) : (
        <button
          data-nav-item
          type="button"
          aria-expanded={isOpen}
          onClick={() => onToggle(group.key)}
          className={`group mx-2.5 flex min-h-10 w-[calc(100%-1.25rem)] cursor-pointer items-center gap-2.5 rounded-xl border px-2 py-1.5 text-sm font-semibold transition-[background-color,border-color,color] duration-150 ${
            hasActive ? "border-border/45 bg-ink-300/40 text-txt-1" : groupLocked ? "border-transparent bg-transparent text-txt-4 opacity-70 hover:border-border/45 hover:bg-ink-300/55 hover:text-txt-2" : "border-transparent bg-transparent text-txt-2 hover:border-border/45 hover:bg-ink-300/55 hover:text-txt-1"
          }`}
        >
          <span className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${hasActive ? "bg-(--tapiz-selected) text-(--tapiz-selected-fg)" : "text-txt-3 group-hover:bg-ink-100/60 group-hover:text-txt-1"}`}>{group.icon}</span>
          <span className="flex-1 text-left tracking-[0.01em]">{group.label}</span>
          {groupLocked && (
            <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center">
              <Lock size={12} />
            </span>
          )}
          <svg
            className={`h-3 w-3 shrink-0 transition-transform duration-150 ${isOpen ? "rotate-180" : ""}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2.5}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </button>
      )}

      {!collapsed && (
        <div
          className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
            isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="overflow-hidden">
            <div className="mb-1 ml-6 mr-2.5 mt-1 border-l border-border/50 pl-2">
              {group.items.map((item) => {
                const itemDisabled = !!item.disabled;
                const active = !itemDisabled && pathname === item.to;
                const itemLocked =
                  !itemDisabled && (groupLocked || !!(item.requiredFeature && !hasFeature(item.requiredFeature)));
                const className = `group mb-0.5 flex min-h-9 items-center gap-2 rounded-lg border py-1.5 pl-2 pr-2 text-xs-plus no-underline transition-[background-color,border-color,color] duration-150 ${
                  itemDisabled
                    ? "cursor-not-allowed border-transparent font-medium text-txt-4 opacity-50"
                    : active
                      ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) font-semibold text-txt-1"
                      : itemLocked
                        ? "border-transparent font-medium text-txt-4 opacity-70 hover:bg-ink-300/55 hover:text-txt-2"
                        : "border-transparent font-medium text-txt-3 hover:bg-ink-300/55 hover:text-txt-1"
                }`;
                const content = (
                  <>
                    <span
                      className={`inline-flex h-4 w-4 shrink-0 items-center justify-center ${
                        active ? "text-txt-1" : itemLocked || itemDisabled ? "text-txt-4" : "text-txt-4 group-hover:text-txt-2"
                      }`}
                    >
                      {item.icon}
                    </span>
                    <span className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap">
                      {item.label}
                    </span>
                    {itemDisabled && (
                      <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center text-txt-4">
                        <Wrench size={11} />
                      </span>
                    )}
                    {itemLocked && (
                      <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center text-txt-4">
                        <Lock size={11} />
                      </span>
                    )}
                    {active && !itemLocked && <span className="ml-auto h-3.5 w-1 shrink-0 rounded-full bg-txt-1 transition-opacity group-hover/pin:opacity-0" />}
                  </>
                );

                if (itemDisabled) {
                  return (
                    <span
                      key={item.to}
                      aria-disabled="true"
                      title={t("featureUnavailable.tooltip")}
                      className={className}
                    >
                      {content}
                    </span>
                  );
                }

                return (
                  <div key={item.to} className="group/pin relative">
                    <Link to={item.to} className={className}>
                      {content}
                    </Link>
                    <NavPinButton to={item.to} label={item.label} className="right-1" />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {collapsed && hasActive && (
        <div className="flex justify-center pb-0.5">
          <span className="h-1 w-1 rounded-full bg-txt-1" />
        </div>
      )}
    </div>
  );
}
