/**
 * Inactivity lock for teaching staff: after this many minutes without activity the web app shows
 * "Sesija je zaključana" and asks for the password again. Each assistant chooses it in Settings;
 * stored on `assistants.idle_lock_minutes`.
 */
export const IDLE_LOCK_DEFAULT_MINUTES = 30;
export const IDLE_LOCK_MIN_MINUTES = 5;
// Capped at the staff session length (JWT_EXPIRY, 8 h): a longer choice could never take effect.
export const IDLE_LOCK_MAX_MINUTES = 8 * 60;

export function isValidIdleLockMinutes(minutes: number): boolean {
  return Number.isInteger(minutes) && minutes >= IDLE_LOCK_MIN_MINUTES && minutes <= IDLE_LOCK_MAX_MINUTES;
}
