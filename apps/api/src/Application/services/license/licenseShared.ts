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
    return { plan: "starter", licenseId: null, licenseActive: false, licenseExpiresAt: null, status: "none", isTrial: false, graceUntil: null };
  }
  const g = graceUntil(license.expiresAt);
  return {
    plan: license.plan,
    licenseId: license.id,
    licenseActive: true,
    licenseExpiresAt: license.expiresAt ? license.expiresAt.toISOString() : null,
    status: license.status,
    isTrial: license.isTrial,
    graceUntil: g ? g.toISOString() : null,
  };
}

export function bestLicense(licenses: License[], now = new Date()): License | null {
  return licenses
    .filter((l) => l.status === "active" && (!l.expiresAt || (graceUntil(l.expiresAt) ?? l.expiresAt) >= now))
    .sort((a, b) => PLAN_RANK[b.plan] - PLAN_RANK[a.plan])[0] ?? null;
}
