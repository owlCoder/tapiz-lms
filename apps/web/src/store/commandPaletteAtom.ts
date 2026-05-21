import { atom } from "jotai";

export const commandPaletteOpenAtom = atom(false);

const MAX_RECENT = 5;
const STORAGE_KEY = "cmd-recent-searches";

function loadRecent(): string[] {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]"); } catch { return []; }
}

export const recentSearchesAtom = atom<string[]>(loadRecent());

export const addRecentSearchAtom = atom(null, (_get, set, query: string) => {
  set(recentSearchesAtom, (prev) => {
    const next = [query, ...prev.filter((q) => q !== query)].slice(0, MAX_RECENT);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return next;
  });
});

export const clearRecentSearchesAtom = atom(null, (_get, set) => {
  localStorage.removeItem(STORAGE_KEY);
  set(recentSearchesAtom, []);
});
