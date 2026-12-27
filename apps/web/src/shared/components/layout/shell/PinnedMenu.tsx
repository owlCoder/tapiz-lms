import { useMemo } from "react";
import { Pin } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { flattenNav, usePinnedPages } from "../../../../features/personalization";
import type { NavEntry } from "../../../../types/NavItem";
import { NavMenu } from "./NavMenu";

/** The pages the reader pinned, behind one pin button. Nothing when there are none. */
export function PinnedMenu({ navItems }: { navItems: NavEntry[] }) {
  const { t } = useNamespace("common");
  const { pins } = usePinnedPages();
  // Pins resolve against today's menu, so a page that left the menu drops out of the pinned list.
  const pinned = useMemo(() => {
    const leaves = flattenNav(navItems);
    // One plain list: the column headings of their own menus make no sense here.
    return pins.flatMap((to) => leaves.filter((leaf) => leaf.to === to).map((leaf) => ({ ...leaf, section: undefined })));
  }, [navItems, pins]);

  if (pinned.length === 0) return null;
  return <div className="hidden lg:block"><NavMenu compact label={t("nav.pinned")} icon={<Pin size={16} />} items={pinned} /></div>;
}
