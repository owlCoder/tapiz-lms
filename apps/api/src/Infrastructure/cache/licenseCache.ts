import { getValkeyClient } from "./valkeyClient";
import { cacheKey } from "../../shared/cacheKey";
import type { EffectiveLicenseSnapshot, LicenseBoundType } from "../../Domain/models/License";
import type { PlanType } from "../../Domain/types";
import { PLAN_RANK } from "../../Domain/types";

// License state changes rarely and is explicitly overwritten/invalidated on admin actions,
// so a slightly longer TTL reduces serverless cache misses without weakening revocation.
const LICENSE_TTL_SECONDS = 900;
const GRACE_PERIOD_DAYS = Number.parseInt(process.env.LICENSE_GRACE_DAYS ?? "7", 10) || 7;
const INACTIVE_LICENSE_SNAPSHOT: EffectiveLicenseSnapshot = {
  plan: "starter",
  licenseId: null,
  licenseActive: false,
  licenseExpiresAt: null,
  status: "none",
  isTrial: false,
  graceUntil: null,
  earlyRenewalEligible: false,
  earlyRenewalDiscountPercent: null,
};

export const licenseCacheKey = (boundType: LicenseBoundType, boundId: number) =>
  cacheKey("license", boundType, boundId);

export function graceUntil(expiresAt: Date | string | null): Date | null {
  if (!expiresAt) return null;
  const d = typeof expiresAt === "string" ? new Date(expiresAt) : expiresAt;
  if (Number.isNaN(d.getTime())) return null;
  return new Date(d.getTime() + GRACE_PERIOD_DAYS * 24 * 3600 * 1000);
}

export function subtractLicenseGracePeriod(base: Date): Date {
  return new Date(base.getTime() - GRACE_PERIOD_DAYS * 24 * 3600 * 1000);
}

export function snapshotIsUsable(snapshot: EffectiveLicenseSnapshot, now = new Date()): boolean {
  if (!snapshot.licenseActive || snapshot.status !== "active") return false;
  if (!snapshot.licenseExpiresAt) return true;
  const hardCutoff = snapshot.graceUntil ? new Date(snapshot.graceUntil) : new Date(snapshot.licenseExpiresAt);
  return hardCutoff >= now;
}

export function strongestSnapshot(snapshots: Array<EffectiveLicenseSnapshot | null | undefined>, now = new Date()): EffectiveLicenseSnapshot {
  const usable: EffectiveLicenseSnapshot[] = [];
  for (const s of snapshots) {
    if (s && snapshotIsUsable(s, now)) usable.push(s);
  }
  if (usable.length === 0) {
    return INACTIVE_LICENSE_SNAPSHOT;
  }
  return usable.sort((a, b) => PLAN_RANK[b.plan as PlanType] - PLAN_RANK[a.plan as PlanType])[0];
}

export async function setLicenseSnapshot(boundType: LicenseBoundType, boundId: number, snapshot: EffectiveLicenseSnapshot): Promise<void> {
  try {
    await getValkeyClient().setex(licenseCacheKey(boundType, boundId), LICENSE_TTL_SECONDS, JSON.stringify(snapshot));
  } catch { /* cache is best effort */ }
}

export async function getLicenseSnapshot(boundType: LicenseBoundType, boundId: number): Promise<EffectiveLicenseSnapshot | null> {
  try {
    const raw = await getValkeyClient().get(licenseCacheKey(boundType, boundId));
    if (!raw) return null;
    return JSON.parse(raw) as EffectiveLicenseSnapshot;
  } catch { return null; }
}

/**
 * Batched lookup for multiple bindings (e.g. a user's faculty + university) via a single
 * MGET instead of N parallel GETs, per the Valkey round-trip rule. Order of the result
 * matches `bindings`; a missing/unparsable entry is `null` at that index.
 */
export async function getLicenseSnapshots(
  bindings: Array<{ boundType: LicenseBoundType; boundId: number }>,
): Promise<Array<EffectiveLicenseSnapshot | null>> {
  if (bindings.length === 0) return [];
  try {
    const keys = bindings.map(({ boundType, boundId }) => licenseCacheKey(boundType, boundId));
    const raws = await getValkeyClient().mget(...keys);
    return raws.map((raw) => {
      if (!raw) return null;
      try {
        return JSON.parse(raw) as EffectiveLicenseSnapshot;
      } catch { return null; }
    });
  } catch {
    return bindings.map(() => null);
  }
}

export async function invalidateLicenseSnapshot(boundType: LicenseBoundType, boundId: number): Promise<void> {
  try {
    await getValkeyClient().setex(
      licenseCacheKey(boundType, boundId),
      LICENSE_TTL_SECONDS,
      JSON.stringify(INACTIVE_LICENSE_SNAPSHOT),
    );
  } catch {
    /* non-fatal */
  }
}
