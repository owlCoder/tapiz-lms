import type { EffectiveLicenseSnapshot } from "../../../Domain/models/License";

/**
 * Minimum days-until-expiry for a license to qualify for early-renewal pricing.
 * Institutions renewing this far ahead reduce churn risk / smooth out revenue,
 * so we reward them with a discount on the renewal invoice.
 */
export const EARLY_RENEWAL_DAYS_THRESHOLD_MIN = 60;

/**
 * Maximum days-until-expiry for the discount to still make sense as "early renewal" — beyond
 * this the license isn't up for renewal in any real sense yet, so there's nothing to reward.
 * Without an upper bound every freshly-activated license would be permanently "eligible".
 */
export const EARLY_RENEWAL_DAYS_THRESHOLD_MAX = 120;

/** Percentage off the renewal price applied when a license is early-renewal eligible. */
export const EARLY_RENEWAL_DISCOUNT_PERCENT = 10;

/**
 * Pure eligibility check: an active, non-trial license with a known expiry that falls inside the
 * `[EARLY_RENEWAL_DAYS_THRESHOLD_MIN, EARLY_RENEWAL_DAYS_THRESHOLD_MAX]` days-until-expiry window.
 * Trials are excluded — there is no "renewal" price to discount yet. A license without
 * `licenseExpiresAt` (shouldn't normally happen for an active license) is not eligible.
 */
export function isEarlyRenewalEligible(
  snapshot: Pick<EffectiveLicenseSnapshot, "licenseActive" | "status" | "isTrial" | "licenseExpiresAt">,
  now = new Date(),
): boolean {
  if (!snapshot.licenseActive || snapshot.status !== "active" || snapshot.isTrial) return false;
  if (!snapshot.licenseExpiresAt) return false;
  const expiresAt = new Date(snapshot.licenseExpiresAt);
  if (Number.isNaN(expiresAt.getTime())) return false;
  const daysUntilExpiry = (expiresAt.getTime() - now.getTime()) / (24 * 3600 * 1000);
  return daysUntilExpiry >= EARLY_RENEWAL_DAYS_THRESHOLD_MIN && daysUntilExpiry <= EARLY_RENEWAL_DAYS_THRESHOLD_MAX;
}

/** Applies `EARLY_RENEWAL_DISCOUNT_PERCENT` off a minor-unit price, rounded to the nearest minor unit. */
export function applyEarlyRenewalDiscount(unitPriceMinor: number): number {
  return Math.round(unitPriceMinor * (100 - EARLY_RENEWAL_DISCOUNT_PERCENT) / 100);
}

/**
 * Augments a bare `EffectiveLicenseSnapshot` (as produced by `snapshotFromLicense`/cache reads)
 * with early-renewal eligibility computed against `now` — never persisted into the cached
 * snapshot itself, so eligibility near the threshold boundary stays accurate even inside the
 * license cache's TTL window.
 */
export function withEarlyRenewal(
  snapshot: EffectiveLicenseSnapshot,
  now = new Date(),
): EffectiveLicenseSnapshot {
  const eligible = isEarlyRenewalEligible(snapshot, now);
  return {
    ...snapshot,
    earlyRenewalEligible: eligible,
    earlyRenewalDiscountPercent: eligible ? EARLY_RENEWAL_DISCOUNT_PERCENT : null,
  };
}
