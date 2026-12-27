import type { ReactNode } from "react";
import type { NavEntry } from "../../../types/NavItem";

export type SearchKind = "page" | "subject" | "student" | "action";
export type SearchFilter = "all" | SearchKind;

export interface SearchItem {
  id: string;
  kind: SearchKind;
  label: string;
  /** Where it sits or what tells it apart: the menu of a page, the code of a subject. */
  detail?: string;
  icon: ReactNode;
  to?: string;
  /** An action runs in place instead of navigating. */
  run?: () => void;
}

export interface SearchSection {
  key: string;
  title: string;
  items: SearchItem[];
}

export const KIND_ORDER: SearchKind[] = ["page", "subject", "student", "action"];

/** Lower case without diacritics, so "pregled racuna" finds "Pregled računa". */
export function fold(text: string): string {
  return text.toLocaleLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "dj");
}

/** How well an item answers the query: 0 is not at all. */
function score(item: SearchItem, query: string): number {
  const label = fold(item.label);
  if (label.startsWith(query)) return 4;
  if (label.split(/\s+/).some((word) => word.startsWith(query))) return 3;
  if (label.includes(query)) return 2;
  const whole = `${label} ${fold(item.detail ?? "")}`;
  return query.split(/\s+/).every((word) => whole.includes(word)) ? 1 : 0;
}

/** Matching items by kind, the best match first inside each and the best kind on top. */
export function rank(items: SearchItem[], query: string): { kind: SearchKind; items: SearchItem[] }[] {
  const folded = fold(query.trim());
  if (!folded) return [];
  const scored = items
    .map((item) => ({ item, score: score(item, folded) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);
  const kinds = [...new Set(scored.map((entry) => entry.item.kind))];
  return kinds.map((kind) => ({ kind, items: scored.filter((entry) => entry.item.kind === kind).map((entry) => entry.item) }));
}

/** Every page of the menu, one group per menu; the single pages share the first group. */
export function sitemap(entries: NavEntry[], homeTitle: string): SearchSection[] {
  const single: SearchItem[] = [];
  const groups: SearchSection[] = [];
  for (const entry of entries) {
    if (entry.kind === "item") {
      single.push({ id: entry.item.to, kind: "page", label: entry.item.label, icon: entry.item.icon, to: entry.item.to });
      continue;
    }
    groups.push({
      key: entry.group.key,
      title: entry.group.label,
      items: entry.group.items.filter((item) => !item.disabled).map((item) => ({
        id: item.to,
        kind: "page",
        label: item.label,
        detail: item.section ? `${entry.group.label} › ${item.section}` : entry.group.label,
        icon: item.icon,
        to: item.to,
      })),
    });
  }
  return single.length ? [{ key: "home", title: homeTitle, items: single }, ...groups] : groups;
}
