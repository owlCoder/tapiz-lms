import { Link } from "react-router-dom";
import { LockIcon } from "@tapizlabs/ui";
import type { NavGroup } from "../../../../types/NavItem";
import { usePlan } from "../../../../features/plan";

interface DesktopSidebarNavGroupProps {
  group: NavGroup;
  collapsed: boolean;
  pathname: string;
  isOpen: boolean;
  onToggle: (key: string) => void;
}

export function DesktopSidebarNavGroup({
  group,
  collapsed,
  pathname,
  isOpen,
  onToggle,
}: DesktopSidebarNavGroupProps) {
  const { hasFeature } = usePlan();
  const groupLocked = !!(group.requiredFeature && !hasFeature(group.requiredFeature));
  const hasActive = group.items.some((item) => item.to === pathname);

  return (
    <div>
      {collapsed ? (
        <Link
          to={group.items[0]?.to ?? "#"}
          title={group.label}
          className={`flex w-full items-center justify-center px-0 py-2.5 no-underline transition-[background,color] duration-100 ${
            hasActive ? "text-primary-300" : groupLocked ? "text-txt-4 opacity-70 hover:bg-ink-300 hover:text-txt-2" : "text-txt-2 hover:bg-ink-300 hover:text-txt-1"
          }`}
        >
          <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center">{group.icon}</span>
        </Link>
      ) : (
        <button
          onClick={() => onToggle(group.key)}
          className={`flex w-full cursor-pointer items-center gap-2.5 border-none bg-transparent px-3.5 py-2.5 text-[13px] font-semibold transition-[background,color] duration-100 ${
            hasActive ? "text-primary-300" : groupLocked ? "text-txt-4 opacity-70 hover:bg-ink-300 hover:text-txt-2" : "text-txt-2 hover:bg-ink-300 hover:text-txt-1"
          }`}
        >
          <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center">{group.icon}</span>
          <span className="flex-1 text-left tracking-[0.01em]">{group.label}</span>
          {groupLocked && (
            <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center">
              <LockIcon size={12} />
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
            <div className="pb-0.5">
              {group.items.map((item) => {
                const active = pathname === item.to;
                const itemLocked = groupLocked || !!(item.requiredFeature && !hasFeature(item.requiredFeature));
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`flex items-center gap-2 py-2 pr-3.5 text-[13px] no-underline transition-[background,color] duration-100 border-l-2 ${
                      active
                        ? "border-l-primary-300 bg-ink-300 font-semibold text-txt-1 pl-8.5"
                        : itemLocked
                          ? "border-l-transparent pl-9 font-medium text-txt-4 opacity-70 hover:bg-ink-300 hover:text-txt-2"
                          : "border-l-transparent pl-9 font-medium text-txt-3 hover:bg-ink-300 hover:text-txt-1"
                    }`}
                  >
                    <span
                      className={`inline-flex h-4 w-4 shrink-0 items-center justify-center ${
                        active ? "text-primary-300" : itemLocked ? "text-txt-4" : "text-txt-4"
                      }`}
                    >
                      {item.icon}
                    </span>
                    <span className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap">
                      {item.label}
                    </span>
                    {itemLocked && (
                      <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center text-txt-4">
                        <LockIcon size={11} />
                      </span>
                    )}
                    {active && !itemLocked && <span className="ml-auto h-1.25 w-1.25 shrink-0 bg-signal-400" />}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {collapsed && hasActive && (
        <div className="flex justify-center pb-0.5">
          <span className="h-1 w-1 bg-signal-400" />
        </div>
      )}
    </div>
  );
}
