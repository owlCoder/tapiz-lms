import type { NavEntry, NavItem } from "../../../../../types/NavItem";
import type { UserRole } from "../../../../../types/UserRole";

export function flattenNav(entries: NavEntry[]): NavItem[] {
  const items: NavItem[] = [];
  for (const entry of entries) {
    if (entry.kind === "item") {
      items.push(entry.item);
    } else {
      items.push(...entry.group.items);
    }
  }
  return items;
}

export function splitPrimaryAndExtraEntries(navItems: NavEntry[]) {
  const allFlat = flattenNav(navItems);
  // Roles can pin their most used actions to the bar (see NavItem.mobileSlot); otherwise the
  // first four entries are used, as before.
  const slotted = allFlat
    .filter((item) => item.mobileSlot != null)
    .sort((a, b) => (a.mobileSlot ?? 0) - (b.mobileSlot ?? 0));
  const primaryItems = (slotted.length > 0 ? slotted : allFlat).slice(0, 4);
  const primaryPaths = new Set(primaryItems.map((item) => item.to));

  const extraEntries = navItems
    .map((entry) => {
      if (entry.kind === "item") {
        return primaryPaths.has(entry.item.to) ? null : entry;
      }
      const filtered = entry.group.items.filter((item) => !primaryPaths.has(item.to));
      return filtered.length > 0
        ? { kind: "group" as const, group: { ...entry.group, items: filtered } }
        : null;
    })
    .filter(Boolean) as NavEntry[];

  return { primaryItems, extraEntries };
}

export function roleLabel(role: UserRole | undefined, t: (key: string) => string): string {
  if (role === "assistant") return t("roles.assistant");
  if (role === "faculty_manager") return t("roles.faculty_manager");
  if (role === "super_admin") return t("roles.super_admin");
  return t("roles.student");
}
