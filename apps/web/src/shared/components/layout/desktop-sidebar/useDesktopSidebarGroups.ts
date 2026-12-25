import { useState } from "react";
import type { NavEntry } from "../../../../types/NavItem";

const STORAGE_KEY = "tapiz-nav-groups";
/** A menu this short is shown open in full; a longer one opens only where the user is. */
const OPEN_ALL_UP_TO = 10;

type Choices = Record<string, boolean>;

function readChoices(): Choices {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    return typeof parsed === "object" && parsed !== null ? (parsed as Choices) : {};
  } catch {
    return {};
  }
}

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
  const [choices, setChoices] = useState<Choices>(readChoices);
  const [seenActiveKey, setSeenActiveKey] = useState<string | null>(null);

  const save = (next: Choices) => {
    setChoices(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  // Arriving in a group that was closed earlier (search, a link) must show the current page.
  if (activeGroupKey !== seenActiveKey) {
    setSeenActiveKey(activeGroupKey);
    if (activeGroupKey && choices[activeGroupKey] === false) save({ ...choices, [activeGroupKey]: true });
  }

  const grouped = navItems.flatMap((entry) => (entry.kind === "group" ? entry.group.items : []));
  const openAll = grouped.length <= OPEN_ALL_UP_TO;
  const openGroups = new Set(
    navItems.flatMap((entry) => {
      if (entry.kind !== "group") return [];
      const { key } = entry.group;
      return (choices[key] ?? (openAll || key === activeGroupKey)) ? [key] : [];
    }),
  );

  const toggleGroup = (key: string) => save({ ...choices, [key]: !openGroups.has(key) });
  const openGroup = (key: string) => save({ ...choices, [key]: true });

  return { openGroups, toggleGroup, openGroup };
}
