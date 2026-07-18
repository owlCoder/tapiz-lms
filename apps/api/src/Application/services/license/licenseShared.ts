import type { License, EffectiveLicenseSnapshot } from "../../../Domain/models/License";
import { PLAN_RANK } from "../../../Domain/types";
import type { PlanType } from "../../../Domain/types";
import { graceUntil } from "../../../Infrastructure/cache/licenseCache";

/** License columns shared by both faculties and universities, written on snapshot sync. */
export type LicenseSnapshotColumns = {
  plan: PlanType;
  licenseActive: boolean | null;
  licenseId: number | null;
  licenseExpiresAt: Date | null;
  licenseUpdatedAt: Date;
};

export function addDays(base: Date, days: number): Date {
  return new Date(base.getTime() + days * 24 * 3600 * 1000);
}

export function snapshotFromLicense(license: License | null): EffectiveLicenseSnapshot {
  if (!license || license.status !== "active") {
    return {
      plan: "starter", licenseId: null, licenseActive: false, licenseExpiresAt: null, status: "none",
      isTrial: false, graceUntil: null, earlyRenewalEligible: false, earlyRenewalDiscountPercent: null,
    };
  }
  const g = graceUntil(license.expiresAt);
  // Eligibility is recomputed at every read boundary (see `withEarlyRenewal`), never trusted
  // from here — this constructor just needs to satisfy the type with safe defaults.
  return {
    plan: license.plan,
    licenseId: license.id,
    licenseActive: true,
    licenseExpiresAt: license.expiresAt ? license.expiresAt.toISOString() : null,
    status: license.status,
    isTrial: license.isTrial,
    graceUntil: g ? g.toISOString() : null,
    earlyRenewalEligible: false,
    earlyRenewalDiscountPercent: null,
  };
}

export function bestLicense(licenses: License[], now = new Date()): License | null {
  return licenses
    .filter((l) => l.status === "active" && (!l.expiresAt || (graceUntil(l.expiresAt) ?? l.expiresAt) >= now))
    .sort((a, b) => PLAN_RANK[b.plan] - PLAN_RANK[a.plan])[0] ?? null;
}

/**
 * Effective storage quota for a binding: the best active license's own
 * `maxStorageBytes` override wins if set (a negotiated campus deal renting
 * more than the plan default), otherwise falls back to the plan's default
 * `maxStorageBytes`. Returns `null` for unlimited (no quota enforced).
 * Mirrors the `maxSubjects` override precedent conceptually, but is the
 * first resolver to actually read a license's own limit column — unlike
 * `SubjectBaseService.resolveMaxSubjects()`, which only ever reads the
 * plan default and never consults `license.maxSubjects`.
 */
export function resolveStorageQuotaBytes(
  license: License | null,
  planDefaultBytes: number | null,
): number | null {
  if (license?.maxStorageBytes != null) return license.maxStorageBytes;
  return planDefaultBytes;
}
