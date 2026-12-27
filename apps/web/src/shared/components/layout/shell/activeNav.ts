import type { NavEntry, NavItem } from "../../../../types/NavItem";

/** The menu entry the current address belongs to: an exact match, else the longest parent path. */
export function findActiveItem(entries: NavEntry[], pathname: string): NavItem | undefined {
  const items = entries.flatMap((entry) => (entry.kind === "item" ? [entry.item] : entry.group.items));
  const exact = items.find((item) => item.to === pathname);
  if (exact) return exact;
  return items
    .filter((item) => pathname.startsWith(`${item.to}/`) && item.to.split("/").length > 2)
    .sort((a, b) => b.to.length - a.to.length)[0];
}
