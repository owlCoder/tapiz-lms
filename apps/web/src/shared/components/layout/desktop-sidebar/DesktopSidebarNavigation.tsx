import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { NavEntry } from "../../../../types/NavItem";
import { flattenNav, usePinnedPages } from "../../../../features/personalization";
import { DesktopSidebarNavItem } from "./DesktopSidebarNavItem";
import { DesktopSidebarNavGroup } from "./DesktopSidebarNavGroup";

interface DesktopSidebarNavigationProps {
  navItems: NavEntry[];
  pathname: string;
  collapsed: boolean;
  openGroups: Set<string>;
  onToggleGroup: (key: string) => void;
  onExpandGroup: (key: string) => void;
}

export function DesktopSidebarNavigation({
  navItems,
  pathname,
  collapsed,
  openGroups,
  onToggleGroup,
  onExpandGroup,
}: DesktopSidebarNavigationProps) {
  const { t } = useTranslation("common");
  const { pins } = usePinnedPages();
  // Pins resolve against today's menu, so a page that left the menu drops out of the pinned block.
  const pinnedItems = useMemo(() => {
    const leaves = flattenNav(navItems);
    return pins.map((to) => leaves.find((leaf) => leaf.to === to)).filter((leaf) => leaf !== undefined);
  }, [navItems, pins]);

  return (
    <nav className="nav-scroll min-h-0 flex-1 overflow-y-auto py-3" aria-label="Main navigation">
      {pinnedItems.length > 0 ? (
        <div className="mb-2 border-b border-border/60 pb-2" aria-label={t("nav.pinned")} role="group">
          {!collapsed ? (
            <div className="px-5 pb-1.5 pt-0.5 text-3xs font-semibold uppercase tracking-widest text-txt-4">{t("nav.pinned")}</div>
          ) : null}
          {pinnedItems.map((item) => (
            <DesktopSidebarNavItem key={`pin:${item.to}`} item={item} collapsed={collapsed} active={pathname === item.to} />
          ))}
        </div>
      ) : null}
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
            onExpand={onExpandGroup}
          />
        );
      })}
    </nav>
  );
}
