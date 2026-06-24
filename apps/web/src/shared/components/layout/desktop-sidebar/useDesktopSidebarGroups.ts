import { useMemo, useState } from "react";
import type { NavEntry } from "../../../../types/NavItem";

function groupKeyForPath(navItems: NavEntry[], pathname: string): string | null {
  for (const entry of navItems) {
    if (entry.kind === "group" && entry.group.items.some((item) => item.to === pathname)) {
      return entry.group.key;
    }
  }
  return null;
}

export function useDesktopSidebarGroups(navItems: NavEntry[], pathname: string) {
  const activeGroupKey = groupKeyForPath(navItems, pathname);
  const [manuallyOpenGroups, setManuallyOpenGroups] = useState<Set<string>>(
    () => new Set(activeGroupKey ? [activeGroupKey] : []),
  );

  const openGroups = useMemo(() => {
    if (!activeGroupKey || manuallyOpenGroups.has(activeGroupKey)) {
      return manuallyOpenGroups;
    }
    return new Set([activeGroupKey, ...manuallyOpenGroups]);
  }, [activeGroupKey, manuallyOpenGroups]);

  const toggleGroup = (key: string) => {
    setManuallyOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  return { openGroups, toggleGroup };
}
