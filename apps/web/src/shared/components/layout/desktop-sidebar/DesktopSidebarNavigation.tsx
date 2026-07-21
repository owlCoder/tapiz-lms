import type { NavEntry } from "../../../../types/NavItem";
import { DesktopSidebarNavItem } from "./DesktopSidebarNavItem";
import { DesktopSidebarNavGroup } from "./DesktopSidebarNavGroup";

interface DesktopSidebarNavigationProps {
  navItems: NavEntry[];
  pathname: string;
  collapsed: boolean;
  openGroups: Set<string>;
  onToggleGroup: (key: string) => void;
}

export function DesktopSidebarNavigation({
  navItems,
  pathname,
  collapsed,
  openGroups,
  onToggleGroup,
}: DesktopSidebarNavigationProps) {
  return (
    <nav className="nav-scroll min-h-0 flex-1 overflow-y-auto py-3" aria-label="Main navigation">
      {navItems.map((entry) => {
        if (entry.kind === "item") {
          return (
            <DesktopSidebarNavItem
              key={entry.item.to}
              item={entry.item}
              collapsed={collapsed}
              active={pathname === entry.item.to}
            />
          );
        }

        return (
          <DesktopSidebarNavGroup
            key={entry.group.key}
            group={entry.group}
            collapsed={collapsed}
            pathname={pathname}
            isOpen={openGroups.has(entry.group.key)}
            onToggle={onToggleGroup}
          />
        );
      })}
    </nav>
  );
}
