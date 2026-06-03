export function isVisibleNow(publishAt: Date | null, expiresAt: Date | null): boolean {
  const now = new Date();
  return (!publishAt || publishAt <= now) && (!expiresAt || expiresAt > now);
}
