import { Link } from "react-router-dom";
import type { NavItem } from "../../../../types/NavItem";

interface DesktopSidebarNavItemProps {
  item: NavItem;
  collapsed: boolean;
  active: boolean;
}

const itemClassName = (active: boolean, collapsed: boolean) =>
  `flex items-center gap-2.5 py-2.5 text-[13px] no-underline transition-[background,color] duration-100 border-l-2 ${
    active
      ? "border-l-primary-300 bg-ink-300 font-semibold text-txt-1"
      : "border-l-transparent font-medium text-txt-2 hover:bg-ink-300 hover:text-txt-1"
  } ${
    collapsed
      ? "justify-center px-0"
      : active
        ? "pl-3 pr-3.5"
        : "px-3.5"
  }`;

export function DesktopSidebarNavItem({ item, collapsed, active }: DesktopSidebarNavItemProps) {
  const content = (
    <>
      <span
        className={`inline-flex h-4 w-4 shrink-0 items-center justify-center ${
          active ? "text-primary-300" : "text-inherit"
        }`}
      >
        {item.icon}
      </span>
      {!collapsed && <span>{item.label}</span>}
      {!collapsed && active && <span className="ml-auto h-1.25 w-1.25 shrink-0 bg-signal-400" />}
    </>
  );

  if (item.external) {
    return (
      <a
        href={item.to}
        target="_blank"
        rel="noopener noreferrer"
        title={collapsed ? item.label : undefined}
        className={itemClassName(false, collapsed)}
      >
        {content}
      </a>
    );
  }

  return (
    <Link
      to={item.to}
      title={collapsed ? item.label : undefined}
      className={itemClassName(active, collapsed)}
    >
      {content}
    </Link>
  );
}
