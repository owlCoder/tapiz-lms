import { Link } from "react-router-dom";
import { Lock } from "@tapizlabs/ui";
import type { NavItem } from "../../../../types/NavItem";
import { usePlan } from "../../../../features/plan";

interface DesktopSidebarNavItemProps {
  item: NavItem;
  collapsed: boolean;
  active: boolean;
}

const itemClassName = (active: boolean, collapsed: boolean, locked: boolean) =>
  `group relative mx-2.5 mb-1 flex min-h-10 items-center gap-2.5 rounded-xl border py-1.5 text-sm no-underline transition-[background-color,border-color,color,box-shadow,transform] duration-150 ${
    active
      ? "border-primary-300/18 bg-primary-300/10 font-semibold text-txt-1 shadow-sm"
      : locked
        ? "border-transparent font-medium text-txt-4 opacity-70 hover:border-border/45 hover:bg-ink-300/55 hover:text-txt-2"
        : "border-transparent font-medium text-txt-2 hover:border-border/45 hover:bg-ink-300/55 hover:text-txt-1"
  } ${collapsed ? "justify-center px-0" : "px-2"}`;

export function DesktopSidebarNavItem({ item, collapsed, active }: DesktopSidebarNavItemProps) {
  const { hasFeature } = usePlan();
  const locked = !!(item.requiredFeature && !hasFeature(item.requiredFeature));

  const content = (
    <>
      <span
        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
          active
            ? "bg-primary-300/12 text-primary-300"
            : locked
              ? "text-txt-4"
              : "text-txt-3 group-hover:bg-ink-100/60 group-hover:text-txt-1"
        }`}
      >
        {item.icon}
      </span>
      {!collapsed && <span>{item.label}</span>}
      {!collapsed && locked && (
        <span className="ml-auto inline-flex h-4 w-4 shrink-0 items-center justify-center text-txt-4">
          <Lock size={12} />
        </span>
      )}
      {!collapsed && active && !locked && <span className="ml-auto h-4 w-1 shrink-0 rounded-full bg-primary-300" />}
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
