import type { Release } from "../../pages/public/changelog/types";

const WHATS_NEW_KEY = "tapiz_whats_new_seen_version";
const DEFAULT_EXPIRY_DAYS = 7;

export function shouldShowWhatsNew(release: Release): boolean {
  const seenVersion = localStorage.getItem(WHATS_NEW_KEY);
  if (seenVersion === release.version) return false;

  const daysSinceRelease = (Date.now() - new Date(release.date).getTime()) / 86_400_000;
  return daysSinceRelease <= (release.expiryDays ?? DEFAULT_EXPIRY_DAYS);
}

export function markWhatsNewSeen(version: string) {
  localStorage.setItem(WHATS_NEW_KEY, version);
}

/** Marks the menu entry until the slides of this version have been closed once. */
export function hasUnseenWhatsNew(version: string): boolean {
  // Releases carry the platform suffix ("-w"), the running app's version does not.
  const bare = (value: string) => value.replace(/-[wa]$/, "");
  return bare(localStorage.getItem(WHATS_NEW_KEY) ?? "") !== bare(version);
}
