import type { NavEntry, NavItem } from "../../types/NavItem";

/** A navigable page from the role's menu, with the group it lives in for context. */
export interface NavLeaf extends NavItem {
  groupLabel?: string;
}

/** Every page in the menu, in menu order, once each. Disabled and external entries are left out. */
export function flattenNav(entries: NavEntry[]): NavLeaf[] {
  const seen = new Set<string>();
  const leaves: NavLeaf[] = [];
  const add = (item: NavItem, groupLabel?: string) => {
    if (item.disabled || item.external || seen.has(item.to)) return;
    seen.add(item.to);
    leaves.push({ ...item, groupLabel });
  };
  for (const entry of entries) {
    if (entry.kind === "item") add(entry.item);
    else entry.group.items.forEach((item) => add(item, entry.group.label));
  }
  return leaves;
}
