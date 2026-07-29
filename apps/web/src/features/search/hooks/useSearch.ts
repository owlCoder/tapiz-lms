import { useMemo } from "react";
import { useDebounce } from "../../../shared/hooks/useDebounce";
import type { NavEntry } from "../../../types/NavItem";

export interface SearchResult {
  label: string;
  /** Route to navigate to. Empty for command entries, which carry `run` instead. */
  to: string;
  group?: string;
  icon?: React.ReactNode;
  /**
   * Executed instead of navigating. Present only on command entries (#110) — a result with a
   * `run` performs an action in place and closes the palette rather than changing route.
   */
  run?: () => void;
  /** Stable id for command entries, whose `to` is empty and whose label is translated. */
  id?: string;
}

function flattenNav(entries: NavEntry[]): SearchResult[] {
  const results: SearchResult[] = [];
  for (const entry of entries) {
    if (entry.kind === "item") {
      results.push({ label: entry.item.label, to: entry.item.to, icon: entry.item.icon });
    } else {
      for (const item of entry.group.items) {
        results.push({ label: item.label, to: item.to, group: entry.group.label, icon: item.icon });
      }
    }
  }
  return results;
}

export function useSearch(query: string, navItems: NavEntry[]) {
  const debouncedQuery = useDebounce(query.trim(), 150);
  const allItems = useMemo(() => flattenNav(navItems), [navItems]);

  const results = useMemo(() => {
    if (!debouncedQuery) return [];
    const q = debouncedQuery.toLowerCase();
    return allItems.filter(
      (item) => item.label.toLowerCase().includes(q) || item.group?.toLowerCase().includes(q),
    );
  }, [debouncedQuery, allItems]);

  return results;
}
