export function isVisibleNow(
  publishAt: Date | null,
  expiresAt: Date | null,
  at: Date = new Date(),
): boolean {
  return (!publishAt || publishAt <= at) && (!expiresAt || expiresAt > at);
}

export function hasVisibilityStarted(visibleFrom: Date | null, at: Date = new Date()): boolean {
  return !visibleFrom || visibleFrom <= at;
}
