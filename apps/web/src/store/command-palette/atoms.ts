import { atom } from "jotai";
import {
  buildRecentSearchesList,
  clearRecentSearchesStorage,
  loadRecentSearches,
  persistRecentSearches,
} from "./storage";

export const commandPaletteOpenAtom = atom(false);
export const recentSearchesAtom = atom<string[]>(loadRecentSearches());

export const addRecentSearchAtom = atom(null, (_get, set, query: string) => {
  set(recentSearchesAtom, (prev) => {
    const next = buildRecentSearchesList(prev, query);
    persistRecentSearches(next);
    return next;
  });
});

export const clearRecentSearchesAtom = atom(null, (_get, set) => {
  clearRecentSearchesStorage();
  set(recentSearchesAtom, []);
});
