import { useNamespace } from "../../../../i18n/useNamespace";
import type { NavEntry } from "../../../../types/NavItem";
import { NavLinkItem } from "./NavLinkItem";
import { NavMenu } from "./NavMenu";

/** The menu of wide screens: single pages as links, sections as menus. */
export function TopNav({ navItems, activeTo }: { navItems: NavEntry[]; activeTo?: string }) {
  const { t } = useNamespace("common");

  return (
    <nav className="app-tabs" aria-label={t("sidebar.mainMenu")}>
      {navItems.map((entry) => entry.kind === "item"
        ? <NavLinkItem key={entry.item.to} item={entry.item} variant="tab" active={entry.item.to === activeTo} />
        : <NavMenu key={entry.group.key} label={entry.group.label} icon={entry.group.icon} items={entry.group.items} activeTo={activeTo} />)}
    </nav>
  );
}
