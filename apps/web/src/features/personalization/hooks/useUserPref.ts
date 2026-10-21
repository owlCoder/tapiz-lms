import { useCallback, useEffect, useSyncExternalStore } from "react";
import type { z } from "zod";
import { useAuth } from "../../auth";

/**
 * Per-user value in localStorage, keyed by role and user id so a shared computer never mixes
 * two people's data. Used as the local copy of account settings (see usePersonalization); the value is
 * validated on every read, so a corrupt or outdated entry falls back instead of breaking the page.
 */
const PREFIX = "tapiz:pref";
const listeners = new Set<() => void>();
const snapshots = new Map<string, { raw: string | null; value: unknown }>();

function notify() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useUserPref<T>(name: string, schema: z.ZodType<T>, fallback: T): [T, (next: T | null) => void] {
  const { user } = useAuth();
  const key = `${PREFIX}:${name}:${user?.role ?? "anon"}:${user?.sub ?? 0}`;

  // Another tab changed the same preference.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === key) notify();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [key]);

  const getSnapshot = useCallback((): T => {
    const raw = localStorage.getItem(key);
    const cached = snapshots.get(key);
    if (cached && cached.raw === raw) return cached.value as T;
    let value: T = fallback;
    if (raw !== null) {
      try {
        const parsed = schema.safeParse(JSON.parse(raw));
        if (parsed.success) value = parsed.data;
      } catch {
        value = fallback;
      }
    }
    snapshots.set(key, { raw, value });
    return value;
  }, [key, schema, fallback]);

  const value = useSyncExternalStore(subscribe, getSnapshot);

  const setValue = useCallback((next: T | null) => {
    if (next === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(next));
    notify();
  }, [key]);

  return [value, setValue];
}
