import type { licenseAdminApi } from "../../client/licenseAdminApi";
import { licenseApi } from "../../client/licenseApi";
import type { EffectiveLicenseSnapshot, IssueLicensePayload, LicenseActionResult, LicenseDto, LicenseStatus } from "../../contracts/license/models/licenseModels";
import type { PlanType } from "../../contracts/plan/models/planConfig";

/**
 * Mirrors `apps/api`'s `Application/services/license/earlyRenewal.ts` constants — kept in sync by
 * hand since this eligibility check also needs to run client-side for licenses the current caller
 * doesn't own (e.g. a super-admin picking an institution in the invoice-creation form), where only
 * a `LicenseDto` from `licenseAdminList` is available, not an `EffectiveLicenseSnapshot`.
 */
export const EARLY_RENEWAL_DAYS_THRESHOLD_MIN = 60;
export const EARLY_RENEWAL_DAYS_THRESHOLD_MAX = 120;
export const EARLY_RENEWAL_DISCOUNT_PERCENT = 10;

/** Pure eligibility check against a license's own status/expiry fields (works for `LicenseDto` or `EffectiveLicenseSnapshot`-shaped input). */
export function isEarlyRenewalEligible(
  license: { status: LicenseStatus | "none"; isTrial: boolean; expiresAt?: string | null; licenseExpiresAt?: string | null },
  now = new Date(),
): boolean {
  if (license.status !== "active" || license.isTrial) return false;
  const expiresAtRaw = license.expiresAt ?? license.licenseExpiresAt ?? null;
  if (!expiresAtRaw) return false;
  const expiresAt = new Date(expiresAtRaw);
  if (Number.isNaN(expiresAt.getTime())) return false;
  const daysUntilExpiry = (expiresAt.getTime() - now.getTime()) / (24 * 3600 * 1000);
  return daysUntilExpiry >= EARLY_RENEWAL_DAYS_THRESHOLD_MIN && daysUntilExpiry <= EARLY_RENEWAL_DAYS_THRESHOLD_MAX;
}

/** Applies `EARLY_RENEWAL_DISCOUNT_PERCENT` off a minor-unit price, rounded to the nearest minor unit. */
export function applyEarlyRenewalDiscount(unitPriceMinor: number): number {
  return Math.round(unitPriceMinor * (100 - EARLY_RENEWAL_DISCOUNT_PERCENT) / 100);
}

/**
 * Admin methods delegate to the generated `LicenseAdminApi` client (RouteContract migration —
 * see `apps/api/src/Presentation/contracts/license/licenseAdminContracts.ts`), unwrapping `.data`
 * since these historically returned the bare payload, not the raw AxiosResponse. Public method
 * names/signatures are unchanged so existing `apps/web` consumers need no changes.
 */
export const licenseService = {
  list: async (params?: { status?: LicenseStatus; plan?: PlanType; isTrial?: boolean; search?: string }) =>
    (await import("../../client/licenseAdminApi")).licenseAdminApi.licenseAdminList(params?.status, params?.plan, params?.isTrial, params?.search)
      .then((r) => r.data as unknown as LicenseDto[]),
  issue: async (payload: IssueLicensePayload) =>
    (await import("../../client/licenseAdminApi")).licenseAdminApi.licenseAdminIssue(payload as Parameters<typeof licenseAdminApi.licenseAdminIssue>[0])
      .then((r) => r.data as unknown as LicenseActionResult),
  send: async (id: number, to?: string | null) =>
    (await import("../../client/licenseAdminApi")).licenseAdminApi.licenseAdminSend(id, { to: to ?? null }).then((r) => r.data as unknown as LicenseActionResult),
  revoke: async (id: number, reason?: string | null) =>
    (await import("../../client/licenseAdminApi")).licenseAdminApi.licenseAdminRevoke(id, { reason: reason ?? null }).then((r) => r.data as unknown as LicenseActionResult),
  deactivate: async (id: number) =>
    (await import("../../client/licenseAdminApi")).licenseAdminApi.licenseAdminDeactivate(id).then((r) => r.data as unknown as LicenseActionResult),
  reactivate: async (id: number) =>
    (await import("../../client/licenseAdminApi")).licenseAdminApi.licenseAdminReactivate(id).then((r) => r.data as unknown as LicenseActionResult),
  extend: async (id: number, payload: { expiresAt?: string | null; addDays?: number | null }) =>
    (await import("../../client/licenseAdminApi")).licenseAdminApi.licenseAdminExtend(id, payload).then((r) => r.data as unknown as LicenseActionResult),
  upgrade: async (id: number, payload: IssueLicensePayload) =>
    (await import("../../client/licenseAdminApi")).licenseAdminApi.licenseAdminUpgrade(id, payload as Parameters<typeof licenseAdminApi.licenseAdminUpgrade>[1])
      .then((r) => r.data as unknown as LicenseActionResult),
  activateAsAdmin: async (payload: { key: string; boundType: "faculty" | "university"; boundId: number }) =>
    (await import("../../client/licenseAdminApi")).licenseAdminApi.licenseAdminActivate(payload).then((r) => r.data as unknown as LicenseActionResult),
  delete: async (id: number) => (await import("../../client/licenseAdminApi")).licenseAdminApi.licenseAdminDelete(id).then(() => undefined),
  current: () => licenseApi.licenseCurrent().then((r) => r.data as EffectiveLicenseSnapshot),
  activateForFaculty: (key: string) => licenseApi.licenseActivate({ key }).then((r) => r.data as LicenseActionResult),
};
