import type { SearchResult } from "../hooks/useSearch";

export interface ResultSection {
  title: string;
  items: SearchResult[];
}

/** Sections in the order their first result appears, so the best match stays on top. */
export function groupResults(results: SearchResult[], titleOf: (result: SearchResult) => string): ResultSection[] {
  const sections = new Map<string, SearchResult[]>();
  for (const result of results) {
    const title = titleOf(result);
    const items = sections.get(title);
    if (items) items.push(result);
    else sections.set(title, [result]);
  }
  return [...sections].map(([title, items]) => ({ title, items }));
}
