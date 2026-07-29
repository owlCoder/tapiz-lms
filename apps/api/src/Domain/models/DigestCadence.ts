/**
 * Digest cadence (#71) — how often a user wants their emailed summary.
 *
 * One three-state value rather than a pair of booleans: two booleans make the illegal state
 * "daily AND weekly" representable and force every reader to invent a precedence rule.
 * Persisted as a `varchar(10)` on `assistants.digestCadence` and `students.digestCadence`,
 * constrained by a CHECK (see `sql/migrations/2026-07-29_digest_cadence.sql`) and by Zod at
 * the API edge.
 */
export const DIGEST_CADENCES = ["off", "daily", "weekly"] as const;

export type DigestCadence = (typeof DIGEST_CADENCES)[number];

/** The cadences a scheduled run can target. 'off' is a preference, never a run. */
export const DIGEST_RUN_CADENCES = ["daily", "weekly"] as const;

export type DigestRunCadence = (typeof DIGEST_RUN_CADENCES)[number];

/**
 * How many days of history each cadence summarises.
 *
 * Daily is 1 rather than 7 on purpose: re-sending the same seven-day roll-up every morning is
 * spam, and it trains people to filter the digest away — after which the weekly one they
 * actually wanted is unread too. See `DigestService` for how the daily variant narrows to
 * exceptions instead of repeating the weekly summary.
 */
export const DIGEST_PERIOD_DAYS: Record<DigestRunCadence, number> = {
  daily: 1,
  weekly: 7,
};

/**
 * Narrowing guard for values arriving from the database, which is typed as plain `string`.
 * A row holding anything unexpected (hand-written SQL predating the CHECK constraint) reads as
 * 'off' rather than throwing — failing closed means an unexpected value sends no mail, which is
 * the safe direction for an email feature.
 */
export function toDigestCadence(value: string | null | undefined): DigestCadence {
  return DIGEST_CADENCES.includes(value as DigestCadence) ? (value as DigestCadence) : "off";
}
