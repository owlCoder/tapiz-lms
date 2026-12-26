import { useMemo } from "react";
import { Pin } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { flattenNav, usePinnedPages } from "../../../../features/personalization";
import type { NavEntry } from "../../../../types/NavItem";
import { NavLinkItem } from "./NavLinkItem";
import { NavMenu } from "./NavMenu";

export function TopNav({ navItems, activeTo }: { navItems: NavEntry[]; activeTo?: string }) {
  const { t } = useNamespace("common");
  const { pins } = usePinnedPages();
  // Pins resolve against today's menu, so a page that left the menu drops out of the pinned list.
  const pinnedItems = useMemo(() => {
    const leaves = flattenNav(navItems);
    return pins.map((to) => leaves.find((leaf) => leaf.to === to)).filter((leaf) => leaf !== undefined);
  }, [navItems, pins]);

  return (
    <nav className="app-tabs" aria-label={t("sidebar.mainMenu")}>
      {pinnedItems.length > 0 && <NavMenu label={t("nav.pinned")} icon={<Pin size={16} />} items={pinnedItems} />}
      {navItems.map((entry) =>
        entry.kind === "item" ? (
          <NavLinkItem key={entry.item.to} item={entry.item} variant="tab" active={entry.item.to === activeTo} />
        ) : (
          <NavMenu key={entry.group.key} label={entry.group.label} icon={entry.group.icon} items={entry.group.items} activeTo={activeTo} />
        ),
      )}
    </nav>
  );
}
