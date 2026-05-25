import {
  COMMAND_PALETTE_RECENT_MAX,
  COMMAND_PALETTE_STORAGE_KEY,
} from "./constants";

export function loadRecentSearches(): string[] {
  try {
    return JSON.parse(localStorage.getItem(COMMAND_PALETTE_STORAGE_KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function persistRecentSearches(values: string[]) {
  localStorage.setItem(COMMAND_PALETTE_STORAGE_KEY, JSON.stringify(values));
}

export function clearRecentSearchesStorage() {
  localStorage.removeItem(COMMAND_PALETTE_STORAGE_KEY);
}

export function buildRecentSearchesList(prev: string[], query: string): string[] {
  return [query, ...prev.filter((value) => value !== query)].slice(0, COMMAND_PALETTE_RECENT_MAX);
}
