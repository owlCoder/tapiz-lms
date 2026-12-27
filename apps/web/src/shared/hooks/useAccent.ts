import { useSyncExternalStore } from "react";

/** The colours of the accent, defined in `@tapizlabs/ui` theme.css. The first one is the default.
    `index.html` applies the stored choice before the first paint. */
export const ACCENTS = ["steel", "lime", "teal", "forest", "plum", "graphite"] as const;
export type Accent = (typeof ACCENTS)[number];

const STORAGE_KEY = "ev-accent";
const listeners = new Set<() => void>();

function read(): Accent {
  const stored = localStorage.getItem(STORAGE_KEY);
  return ACCENTS.find((accent) => accent === stored) ?? ACCENTS[0];
}

function apply(accent: Accent) {
  const root = document.documentElement;
  if (accent === ACCENTS[0]) delete root.dataset.accent;
  else root.dataset.accent = accent;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  // A choice made in another tab reaches this one through the storage event.
  const onStorage = (event: StorageEvent) => { if (event.key === STORAGE_KEY) apply(read()); };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function setAccent(accent: Accent) {
  localStorage.setItem(STORAGE_KEY, accent);
  apply(accent);
}

export function useAccent() {
  return { accent: useSyncExternalStore(subscribe, read), setAccent };
}
