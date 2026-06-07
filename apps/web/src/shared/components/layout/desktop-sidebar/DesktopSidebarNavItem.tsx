import { Link } from "react-router-dom";
import { LockIcon } from "@tapizlabs/ui";
import type { NavItem } from "../../../../types/NavItem";
import { usePlan } from "../../../../features/plan";

interface DesktopSidebarNavItemProps {
  item: NavItem;
  collapsed: boolean;
  active: boolean;
}

const itemClassName = (active: boolean, collapsed: boolean, locked: boolean) =>
  `flex items-center gap-2.5 py-2.5 text-[13px] no-underline transition-[background,color] duration-100 border-l-2 ${
    active
      ? "border-l-primary-300 bg-ink-300 font-semibold text-txt-1"
      : locked
        ? "border-l-transparent font-medium text-txt-4 opacity-70 hover:bg-ink-300 hover:text-txt-2"
        : "border-l-transparent font-medium text-txt-2 hover:bg-ink-300 hover:text-txt-1"
  } ${
    collapsed
      ? "justify-center px-0"
      : active
        ? "pl-3 pr-3.5"
        : "px-3.5"
  }`;

export function DesktopSidebarNavItem({ item, collapsed, active }: DesktopSidebarNavItemProps) {
  const { hasFeature } = usePlan();
  const locked = !!(item.requiredFeature && !hasFeature(item.requiredFeature));

  const content = (
    <>
      <span
        className={`inline-flex h-4 w-4 shrink-0 items-center justify-center ${
          active ? "text-primary-300" : locked ? "text-txt-4" : "text-inherit"
        }`}
      >
        {item.icon}
      </span>
      {!collapsed && <span>{item.label}</span>}
      {!collapsed && locked && (
        <span className="ml-auto inline-flex h-4 w-4 shrink-0 items-center justify-center text-txt-4">
          <LockIcon size={12} />
        </span>
      )}
      {!collapsed && active && !locked && <span className="ml-auto h-1.25 w-1.25 shrink-0 bg-signal-400" />}
    </>
  );

  if (item.external) {
    return (
      <a
        href={item.to}
        target="_blank"
        rel="noopener noreferrer"
        title={collapsed ? item.label : undefined}
        className={itemClassName(false, collapsed, locked)}
      >
        {content}
      </a>
    );
  }

  return (
    <Link
      to={item.to}
      title={collapsed ? item.label : undefined}
      className={itemClassName(active, collapsed, locked)}
    >
      {content}
    </Link>
  );
}
